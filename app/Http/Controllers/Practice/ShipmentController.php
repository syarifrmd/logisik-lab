<?php

namespace App\Http\Controllers\Practice;

use App\Enums\TransactionType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Practice\CancelShipmentRequest;
use App\Http\Requests\Practice\ShipmentContactsRequest;
use App\Http\Requests\Practice\StoreShipmentDocumentRequest;
use App\Http\Requests\Practice\StoreShipmentRequest;
use App\Http\Requests\Practice\UpdateShipmentStatusRequest;
use App\Models\Product;
use App\Models\Shipment;
use App\Models\StockTransaction;
use App\Services\BarcodeService;
use App\Services\ShipmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

class ShipmentController extends Controller
{
    use ResolvesWorkspace;

    public function __construct(
        private readonly ShipmentService $shipmentService,
    ) {}

    /**
     * Display a listing of shipments (FR-07).
     */
    public function index(Request $request): Response
    {
        $workspace = $this->workspace($request);

        $shipments = Shipment::where('workspace_id', $workspace->id)
            ->with(['items'])
            ->when($request->input('search'), function ($query, $search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('shipment_number', 'like', "%{$search}%")
                        ->orWhere('tracking_number', 'like', "%{$search}%")
                        ->orWhere('destination', 'like', "%{$search}%")
                        ->orWhere('origin', 'like', "%{$search}%");
                });
            })
            ->when($request->input('shipment_type'), fn ($q, $t) => $q->where('shipment_type', $t))
            ->when($request->input('transport_mode'), fn ($q, $m) => $q->where('transport_mode', $m))
            ->when($request->input('status'), fn ($q, $s) => $q->where('status', $s))
            ->when($request->input('shipping_date'), fn ($q, $d) => $q->whereDate('shipping_date', $d))
            ->orderBy('created_at', 'desc')
            ->orderByDesc('id')
            ->paginate($request->input('per_page', 10))
            ->withQueryString();

        return Inertia::render('practice/shipments/index', [
            'shipments' => $shipments,
            'filters' => $request->only(['search', 'shipment_type', 'transport_mode', 'status', 'shipping_date']),
            'receiptOnly' => $request->routeIs('practice.shipments.receipts'),
        ]);
    }

    /**
     * Show the 5-step wizard form for creating a new shipment.
     */
    public function create(Request $request): Response
    {
        $workspace = $this->workspace($request);

        $availableTransactions = StockTransaction::where('workspace_id', $workspace->id)
            ->whereIn('type', array_column(TransactionType::cases(), 'value'))
            ->whereNull('voided_at')
            ->whereHas('product', fn ($query) => $query->whereNull('archived_at'))
            ->withSum(['shipmentItems as allocated_quantity' => fn ($query) => $query->inActiveShipment()], 'quantity')
            ->orderBy('transaction_date', 'desc')
            ->orderByDesc('id')
            ->get()
            ->map(fn (StockTransaction $tx): array => [
                'id' => $tx->id,
                'type' => $tx->type,
                'transaction_number' => $tx->transaction_number,
                'transaction_date' => $tx->transaction_date->toDateString(),
                'recipient' => $tx->recipient,
                'supplier' => $tx->supplier,
                'remaining' => $tx->quantity - (int) $tx->getAttribute('allocated_quantity'),
                'product_snapshot' => $tx->product_snapshot,
                'stock_condition' => $tx->stock_condition,
            ])->filter(fn (array $item): bool => $item['remaining'] > 0)->values();

        // Products for Import
        $products = Product::where('workspace_id', $workspace->id)
            ->whereNull('archived_at')
            ->orderBy('code', 'asc')
            ->get(['id', 'code', 'name', 'category', 'base_unit', 'stock_good']);

        return Inertia::render('practice/shipments/create', [
            'availableTransactions' => $availableTransactions,
            'products' => $products,
            'initialTransactionId' => $request->integer('transaction_id') ?: ($request->integer('outbound_id') ?: null),
        ]);
    }

    /**
     * Store a newly created shipment.
     */
    public function store(StoreShipmentRequest $request): RedirectResponse
    {
        $workspace = $this->workspace($request);

        try {
            $shipment = $this->shipmentService->createShipment($workspace, $request->validated());

            return redirect()->route('practice.shipments.show', $shipment)
                ->with('toast', ['type' => 'success', 'message' => 'Pengiriman berhasil dijadwalkan.']);
        } catch (ConflictHttpException $e) {
            return back()->withErrors(['store' => $e->getMessage()])->withInput();
        } catch (UnprocessableEntityHttpException $e) {
            return back()->withErrors(['store' => $e->getMessage()])->withInput();
        }
    }

    /**
     * Display the specified shipment detail.
     */
    public function show(Request $request, Shipment $shipment): Response
    {
        $workspace = $this->workspace($request);

        if ($shipment->workspace_id !== $workspace->id) {
            abort(404);
        }

        $shipment->load([
            'items.stockTransaction',
            'documents',
            'statusHistories' => fn ($q) => $q->orderBy('created_at', 'asc'),
        ]);

        if ($shipment->shipment_type === 'import' && $shipment->status === 'received') {
            $shipment->load('items.product:id,archived_at');
        }

        return Inertia::render('practice/shipments/show', [
            'shipment' => $shipment,
        ]);
    }

    public function printReceipt(Request $request, Shipment $shipment, BarcodeService $barcodeService): HttpResponse
    {
        abort_unless($shipment->workspace_id === $this->workspace($request)->id, 404);

        return Inertia::render('practice/shipments/print', [
            'shipment' => $shipment->load('items')->makeVisible(Shipment::RECEIPT_CONTACT_FIELDS),
            'barcodeSvg' => $barcodeService->svg($shipment->shipment_number),
        ])->toResponse($request)->header('Cache-Control', 'private, no-store');
    }

    public function track(Request $request): JsonResponse
    {
        $validated = $request->validate(['code' => ['required', 'string', 'max:50']]);
        $shipmentId = Shipment::where('workspace_id', $this->workspace($request)->id)
            ->where('shipment_number', strtoupper(trim($validated['code'])))
            ->value('id');

        abort_if($shipmentId === null, 404);

        return response()->json(['shipment_id' => $shipmentId])->header('Cache-Control', 'private, no-store');
    }

    public function updateReceipt(ShipmentContactsRequest $request, Shipment $shipment): RedirectResponse
    {
        $shipment->update($request->validated());

        return redirect()->route('practice.shipments.print', $shipment)
            ->with('toast', ['type' => 'success', 'message' => 'Data resi berhasil disimpan.']);
    }

    /**
     * Update shipment status.
     */
    public function updateStatus(UpdateShipmentStatusRequest $request, Shipment $shipment): RedirectResponse
    {
        $workspace = $this->workspace($request);

        if ($shipment->workspace_id !== $workspace->id) {
            abort(404);
        }

        try {
            $validated = $request->validated();
            $this->shipmentService->updateStatus(
                $workspace,
                $shipment,
                $validated['status'],
                $validated['received_date'] ?? null
            );

            return back()->with('toast', ['type' => 'success', 'message' => 'Status pengiriman berhasil diperbarui.']);
        } catch (ConflictHttpException|UnprocessableEntityHttpException $e) {
            return back()->withErrors(['status' => $e->getMessage()]);
        }
    }

    /**
     * Cancel scheduled shipment.
     */
    public function cancel(CancelShipmentRequest $request, Shipment $shipment): RedirectResponse
    {
        $workspace = $this->workspace($request);

        if ($shipment->workspace_id !== $workspace->id) {
            abort(404);
        }

        try {
            $this->shipmentService->cancelShipment($workspace, $shipment, $request->validated()['reason']);

            return back()->with('toast', ['type' => 'success', 'message' => 'Pengiriman berhasil dibatalkan.']);
        } catch (ConflictHttpException|UnprocessableEntityHttpException $e) {
            return back()->withErrors(['cancel' => $e->getMessage()]);
        }
    }

    /**
     * Add document to shipment.
     */
    public function storeDocument(StoreShipmentDocumentRequest $request, Shipment $shipment): RedirectResponse
    {
        $workspace = $this->workspace($request);

        if ($shipment->workspace_id !== $workspace->id) {
            abort(404);
        }

        $validated = $request->validated();

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $validated['attachment_path'] = $file->store('documents', 'private');
            $validated['attachment_name'] = $file->getClientOriginalName();
        }

        $this->shipmentService->addDocument($workspace, $shipment, $validated);

        return back()->with('toast', ['type' => 'success', 'message' => 'Dokumen berhasil ditambahkan.']);
    }
}
