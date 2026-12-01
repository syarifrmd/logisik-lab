<?php

use App\Models\PracticeWorkspace;
use App\Models\Product;
use App\Models\Shipment;
use App\Models\StockTransaction;
use App\Models\User;
use App\Services\WorkspaceService;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

function createWorkflowProduct(PracticeWorkspace $workspace): Product
{
    return Product::create([
        'workspace_id' => $workspace->id,
        'code' => 'BRG-QA-001',
        'name' => 'Produk QA',
        'category' => 'ATK',
        'base_unit' => 'pcs',
        'cost_price' => 5000,
        'selling_price' => 10000,
        'stock_good' => 5,
        'stock_damaged' => 0,
    ]);
}

function createWorkflowOutbound(Product $product, string $transactionNumber = 'BK-QA-001'): StockTransaction
{
    return StockTransaction::create([
        'workspace_id' => $product->workspace_id,
        'product_id' => $product->id,
        'transaction_number' => $transactionNumber,
        'type' => 'outbound',
        'transaction_date' => today()->toDateString(),
        'quantity' => 5,
        'stock_condition' => 'good',
        'unit_price' => 10000,
        'total_amount' => 50000,
        'recipient' => 'Toko Bandung',
        'idempotency_key' => (string) Str::uuid(),
        'product_snapshot' => ['code' => $product->code, 'name' => $product->name, 'category' => $product->category, 'base_unit' => $product->base_unit],
    ]);
}

/**
 * @param  array<int, array<string, int|string>>  $items
 * @return array<string, mixed>
 */
function shipmentWorkflowPayload(array $items): array
{
    return [
        'idempotency_key' => (string) Str::uuid(),
        'shipment_type' => 'domestic',
        'origin' => 'Gudang Jakarta',
        'destination' => 'Toko Bandung',
        'origin_country' => 'Indonesia',
        'destination_country' => 'Indonesia',
        'transport_mode' => 'land',
        'fleet_type' => 'Truk Box',
        'mode_selection_reason' => 'Pengiriman antar kota melalui jalur darat.',
        'estimated_cost' => 100000,
        'cargo_type' => 'general',
        'total_weight_kg' => 10,
        'packaging_type' => 'box',
        'handling_instructions' => 'Hindari basah.',
        'shipping_date' => today()->toDateString(),
        'estimated_arrival_date' => today()->addDays(2)->toDateString(),
        'items' => $items,
    ];
}

test('shipment selection includes the requested outbound and excludes voided and foreign transactions', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $product = createWorkflowProduct($workspace);
    $outbound = createWorkflowOutbound($product);
    $voidedOutbound = createWorkflowOutbound($product, 'BK-QA-002');
    $voidedOutbound->update(['voided_at' => now()]);
    $otherUser = User::factory()->create();
    $otherWorkspace = app(WorkspaceService::class)->getOrCreateForUser($otherUser);
    $otherProduct = createWorkflowProduct($otherWorkspace);
    createWorkflowOutbound($otherProduct);

    $response = $this->actingAs($user)->get(route('practice.shipments.create', ['outbound_id' => $outbound->id]));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('practice/shipments/create')
        ->where('initialTransactionId', $outbound->id)
        ->has('availableTransactions', 1)
        ->where('availableTransactions.0.id', $outbound->id)
        ->where('availableTransactions.0.remaining', 5)
        ->where('availableTransactions.0.recipient', 'Toko Bandung')
        ->where('availableTransactions.0.product_snapshot.name', $product->name));
});

test('a shipment can allocate an existing stock transaction without changing stock', function (string $transactionType, string $shipmentType) {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $product = createWorkflowProduct($workspace);
    $source = StockTransaction::factory()->for($workspace, 'workspace')->for($product)->create([
        'type' => $transactionType,
        'quantity' => 5,
        'product_snapshot' => ['code' => $product->code, 'name' => $product->name, 'category' => $product->category, 'base_unit' => $product->base_unit],
    ]);
    $createUrl = route('practice.shipments.create', ['transaction_id' => $source->id]);

    $this->actingAs($user)->get($createUrl)->assertInertia(fn (Assert $page) => $page
        ->where('initialTransactionId', $source->id)
        ->where('availableTransactions.0.type', $transactionType)
        ->where('availableTransactions.0.remaining', 5));

    $response = $this->post(route('practice.shipments.store'), [
        ...shipmentWorkflowPayload([['stock_transaction_id' => $source->id, 'quantity' => 3]]),
        'shipment_type' => $shipmentType,
        'estimated_cost' => '250000.50',
    ])->assertSessionHasNoErrors()->assertRedirect();

    $this->get($response->headers->get('Location'))->assertInertia(fn (Assert $page) => $page
        ->where('shipment.estimated_cost', '250000.50')
        ->where('shipment.items.0.stock_transaction.id', $source->id)
        ->where('shipment.items.0.quantity', 3));
    $this->get($createUrl)->assertInertia(fn (Assert $page) => $page->where('availableTransactions.0.remaining', 2));
    $this->get(route('practice.products.show', $product))->assertInertia(fn (Assert $page) => $page->where('product.stock_good', 5));

    if ($shipmentType === 'import') {
        $shipment = Shipment::where('workspace_id', $workspace->id)->sole();
        foreach (['shipped', 'in_transit', 'received'] as $status) {
            $this->post(route('practice.shipments.status', $shipment), [
                'status' => $status,
                'received_date' => today()->toDateString(),
            ])->assertSessionHasNoErrors();
        }
        $this->get(route('practice.inbound.create', ['shipment_item_id' => $shipment->items()->sole()->id]))->assertNotFound();
    }
})->with([
    'Barang Masuk for a domestic shipment' => ['inbound', 'domestic'],
    'Saldo Awal for an export shipment' => ['opening', 'export'],
    'Barang Masuk for an import shipment' => ['inbound', 'import'],
]);

test('insufficient stock returns a useful error without recording an outbound transaction', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $product = createWorkflowProduct($workspace);

    $response = $this->actingAs($user)->from(route('practice.outbound.create'))->post(route('practice.outbound.store'), [
        'idempotency_key' => (string) Str::uuid(),
        'product_id' => $product->id,
        'transaction_date' => today()->toDateString(),
        'external_document_number' => 'DO-QA-001',
        'recipient' => 'Toko Bandung',
        'quantity' => 6,
        'reason' => 'sale',
        'stock_condition' => 'good',
        'unit_price' => 10000,
    ]);

    $response->assertRedirect(route('practice.outbound.create'))
        ->assertSessionHasErrors(['stock' => 'Stok tersedia saat ini 5 pcs. Sesuaikan jumlah barang keluar.']);
    $this->assertDatabaseHas('products', ['id' => $product->id, 'stock_good' => 5]);
    $this->assertDatabaseCount('stock_transactions', 0);
    $this->assertDatabaseCount('inventory_movements', 0);
});

test('Barang Masuk cannot be voided while its shipment is active', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $product = createWorkflowProduct($workspace);
    $source = StockTransaction::factory()->for($workspace, 'workspace')->for($product)->create([
        'quantity' => 3,
        'product_snapshot' => ['code' => $product->code, 'name' => $product->name, 'category' => $product->category, 'base_unit' => $product->base_unit],
    ]);
    $this->actingAs($user)->post(route('practice.shipments.store'), shipmentWorkflowPayload([
        ['stock_transaction_id' => $source->id, 'quantity' => 2],
    ]))->assertSessionHasNoErrors();
    $shipment = Shipment::where('workspace_id', $workspace->id)->sole();
    $details = route('practice.inbound.show', $source);
    $void = route('practice.inbound.void', $source);

    $this->from($details)->post($void, ['reason' => 'Dokumen penerimaan dibatalkan.'])
        ->assertSessionHasErrors(['void' => 'Transaksi ini masih digunakan oleh pengiriman aktif.']);
    $this->post(route('practice.shipments.cancel', $shipment), ['reason' => 'Rencana pengiriman dibatalkan.'])
        ->assertSessionHasNoErrors();
    $this->from($details)->post($void, ['reason' => 'Dokumen penerimaan dibatalkan.'])->assertSessionHasNoErrors();
    $this->get($details)->assertInertia(fn (Assert $page) => $page->whereNot('transaction.voided_at', null));
});

test('an allocation cannot use the same transaction twice in one shipment', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $source = createWorkflowOutbound(createWorkflowProduct($workspace));

    $this->actingAs($user)->post(route('practice.shipments.store'), shipmentWorkflowPayload([
        ['stock_transaction_id' => $source->id, 'quantity' => 3],
        ['stock_transaction_id' => $source->id, 'quantity' => 3],
    ]))->assertSessionHasErrors('items.1.stock_transaction_id');

    $this->get(route('practice.shipments.index'))->assertInertia(fn (Assert $page) => $page->has('shipments.data', 0));
});

test('excess shipment allocation returns an error and rolls back the shipment', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $product = createWorkflowProduct($workspace);
    $outbound = createWorkflowOutbound($product);

    $response = $this->actingAs($user)->from(route('practice.shipments.create'))
        ->post(route('practice.shipments.store'), shipmentWorkflowPayload([
            ['stock_transaction_id' => $outbound->id, 'quantity' => 6],
        ]));

    $response->assertRedirect(route('practice.shipments.create'))
        ->assertSessionHasErrors(['store' => 'Jumlah alokasi (6) melebihi sisa kuantitas transaksi BK-QA-001 (Tersisa: 5 pcs).']);
    $this->assertDatabaseCount('shipments', 0);
    $this->assertDatabaseCount('shipment_items', 0);
    $this->assertDatabaseCount('shipment_status_histories', 0);
});

test('shipment status cannot skip steps or change after cancellation', function (string $initialStatus, string $expectedError) {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $shipment = Shipment::create([
        ...shipmentWorkflowPayload([]),
        'workspace_id' => $workspace->id,
        'shipment_number' => 'KRM-QA-001',
        'status' => $initialStatus,
    ]);

    $response = $this->actingAs($user)->from(route('practice.shipments.show', $shipment))
        ->post(route('practice.shipments.status', $shipment), ['status' => 'received', 'received_date' => today()->toDateString()]);

    $response->assertRedirect(route('practice.shipments.show', $shipment))
        ->assertSessionHasErrors(['status' => $expectedError]);
    $this->assertDatabaseHas('shipments', ['id' => $shipment->id, 'status' => $initialStatus, 'received_date' => null]);
    $this->assertDatabaseCount('shipment_status_histories', 0);
})->with([
    'skipped step' => ['scheduled', 'Transisi status dari scheduled ke received tidak diizinkan.'],
    'cancelled shipment' => ['cancelled', 'Pengiriman yang sudah dibatalkan tidak dapat diubah statusnya.'],
]);

test('an import shipment can be scheduled from a master product without an outbound transaction', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $product = createWorkflowProduct($workspace);
    $payload = shipmentWorkflowPayload([['product_id' => $product->id, 'quantity' => 2, 'stock_condition' => 'good']]);
    $payload['shipment_type'] = 'import';
    $payload['origin_country'] = 'Tiongkok';
    $payload['transport_mode'] = 'sea';

    $response = $this->actingAs($user)->post(route('practice.shipments.store'), $payload);

    $shipment = Shipment::where('workspace_id', $workspace->id)->firstOrFail();
    $response->assertSessionHasNoErrors()->assertRedirect(route('practice.shipments.show', $shipment));
    $this->assertDatabaseHas('shipment_items', ['shipment_id' => $shipment->id, 'product_id' => $product->id, 'stock_transaction_id' => null, 'quantity' => 2]);
    $this->assertDatabaseHas('shipments', ['id' => $shipment->id, 'shipment_type' => 'import', 'transport_mode' => 'sea', 'status' => 'scheduled']);
    $this->assertDatabaseHas('products', ['id' => $product->id, 'stock_good' => 5]);
});

test('an export shipment can be scheduled and cancellation releases its outbound allocation', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $product = createWorkflowProduct($workspace);
    $outbound = createWorkflowOutbound($product);
    $payload = shipmentWorkflowPayload([['stock_transaction_id' => $outbound->id, 'quantity' => 3]]);
    $payload['shipment_type'] = 'export';
    $payload['destination_country'] = 'Singapura';
    $payload['transport_mode'] = 'air';

    $response = $this->actingAs($user)->post(route('practice.shipments.store'), $payload);

    $shipment = Shipment::where('workspace_id', $workspace->id)->firstOrFail();
    $response->assertSessionHasNoErrors()->assertRedirect(route('practice.shipments.show', $shipment));
    $this->assertDatabaseHas('shipment_items', ['shipment_id' => $shipment->id, 'stock_transaction_id' => $outbound->id, 'quantity' => 3]);
    $this->assertDatabaseHas('shipments', ['id' => $shipment->id, 'shipment_type' => 'export', 'transport_mode' => 'air']);
    $this->get(route('practice.shipments.create'))->assertInertia(fn (Assert $page) => $page->where('availableTransactions.0.remaining', 2));

    $this->post(route('practice.shipments.cancel', $shipment), ['reason' => 'Pengiriman uji dibatalkan.'])
        ->assertRedirect()->assertSessionHasNoErrors();

    $this->assertDatabaseHas('shipments', ['id' => $shipment->id, 'status' => 'cancelled']);
    $this->get(route('practice.shipments.create'))->assertInertia(fn (Assert $page) => $page->where('availableTransactions.0.remaining', 5));
});

test('a received import supplies muatan for manual Barang Masuk', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $product = createWorkflowProduct($workspace);
    $this->actingAs($user)->post(route('practice.shipments.store'), [
        ...shipmentWorkflowPayload([['product_id' => $product->id, 'quantity' => 2, 'stock_condition' => 'damaged']]),
        'shipment_type' => 'import',
    ])->assertSessionHasNoErrors();
    $shipment = Shipment::where('workspace_id', $workspace->id)->sole();
    $inboundFormUrl = route('practice.inbound.create', ['shipment_item_id' => $shipment->items()->sole()->id]);

    $this->get($inboundFormUrl)->assertNotFound();

    foreach (['shipped', 'in_transit', 'received'] as $status) {
        $this->post(route('practice.shipments.status', $shipment), [
            'status' => $status,
            'received_date' => today()->toDateString(),
        ])->assertSessionHasNoErrors();
    }

    $this->get($inboundFormUrl)
        ->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('practice/inbound/create')
        ->where('receivedItem.shipment_id', $shipment->id)
        ->where('receivedItem.shipment_number', $shipment->shipment_number)
        ->where('receivedItem.product_id', $product->id)
        ->where('receivedItem.quantity', 2)
        ->where('receivedItem.stock_condition', 'damaged'));

    $this->get(route('practice.inbound.index'))->assertInertia(fn (Assert $page) => $page->has('transactions.data', 0));

    $this->post(route('practice.inbound.store'), [
        'idempotency_key' => (string) Str::uuid(),
        'product_id' => $product->id,
        'transaction_date' => today()->toDateString(),
        'external_document_number' => $shipment->shipment_number,
        'supplier' => $shipment->origin,
        'stock_condition' => 'damaged',
        'storage_location' => 'Rak 3',
        'quantity' => 2,
        'unit_price' => 5000,
    ])->assertSessionHasNoErrors();

    $this->get(route('practice.inbound.index'))->assertInertia(fn (Assert $page) => $page
        ->has('transactions.data', 1)
        ->where('transactions.data.0.quantity', 2)
        ->where('transactions.data.0.stock_condition', 'damaged'));

    $this->actingAs(User::factory()->create())->get($inboundFormUrl)->assertNotFound();
});

test('a shipment receipt shows its reference and cargo only to the workspace owner', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $product = createWorkflowProduct($workspace);
    $outbound = createWorkflowOutbound($product);
    $this->actingAs($user)->post(route('practice.shipments.store'), [
        ...shipmentWorkflowPayload([['stock_transaction_id' => $outbound->id, 'quantity' => 3]]),
        'carrier_service' => 'Ekspedisi Mitra',
        'tracking_number' => 'RESI-001',
        'sender_name' => 'Gudang Mitra',
        'sender_address' => 'Jalan Kargo 21',
        'recipient_name' => 'Rani Putri',
        'recipient_address' => 'Jalan Penerimaan 8',
        'recipient_phone' => '0812 8000 0150',
    ])->assertSessionHasNoErrors();
    $shipment = Shipment::where('workspace_id', $workspace->id)->sole();
    $printUrl = '/praktik/transportasi/'.$shipment->id.'/resi';

    $this->get($printUrl)->assertOk()->assertHeader('Cache-Control', 'no-store, private')->assertInertia(fn (Assert $page) => $page
        ->component('practice/shipments/print')
        ->where('shipment.shipment_number', $shipment->shipment_number)
        ->where('shipment.tracking_number', 'RESI-001')
        ->where('shipment.carrier_service', 'Ekspedisi Mitra')
        ->where('shipment.destination', 'Toko Bandung')
        ->where('shipment.sender_name', 'Gudang Mitra')
        ->where('shipment.sender_address', 'Jalan Kargo 21')
        ->where('shipment.recipient_name', 'Rani Putri')
        ->where('shipment.recipient_address', 'Jalan Penerimaan 8')
        ->where('shipment.recipient_phone', '0812 8000 0150')
        ->where('shipment.total_weight_kg', '10.000')
        ->where('barcodeSvg', fn (string $barcode): bool => str_contains($barcode, '<svg') && str_contains($barcode, '<rect'))
        ->where('shipment.items.0.product_name_snapshot', 'Produk QA')
        ->where('shipment.items.0.quantity', 3));

    $this->actingAs(User::factory()->create())->get($printUrl)->assertNotFound();
});

test('the receipt list finds a shipment by its carrier tracking number', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $outbound = createWorkflowOutbound(createWorkflowProduct($workspace));
    $this->actingAs($user)->post(route('practice.shipments.store'), [
        ...shipmentWorkflowPayload([['stock_transaction_id' => $outbound->id, 'quantity' => 1]]),
        'tracking_number' => 'RESI-MITRA-001',
    ])->assertSessionHasNoErrors();

    $this->get('/praktik/transportasi/resi?search=MITRA-001')->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('practice/shipments/index')
            ->where('receiptOnly', true)
            ->has('shipments.data', 1)
            ->where('shipments.data.0.tracking_number', 'RESI-MITRA-001'));
});

test('a scanned receipt resolves its shipment only in the current workspace', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $source = createWorkflowOutbound(createWorkflowProduct($workspace));
    $this->actingAs($user)->post(route('practice.shipments.store'), shipmentWorkflowPayload([
        ['stock_transaction_id' => $source->id, 'quantity' => 1],
    ]))->assertSessionHasNoErrors();
    $shipment = Shipment::where('workspace_id', $workspace->id)->sole();
    $search = '/praktik/transportasi/lacak';
    $url = $search.'?'.http_build_query(['code' => ' '.strtolower($shipment->shipment_number).' ']);

    $this->getJson($url)->assertOk()->assertHeader('Cache-Control', 'no-store, private')->assertExactJson(['shipment_id' => $shipment->id]);
    $this->getJson($search.'?code=BRG001')->assertNotFound();
    $this->getJson($search.'?code[]=invalid')->assertUnprocessable()->assertJsonValidationErrors('code');
    $this->actingAs(User::factory()->create())->getJson($url)->assertNotFound();
});

test('the owner can complete a legacy receipt without changing shipment details', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $outbound = createWorkflowOutbound(createWorkflowProduct($workspace));
    $this->actingAs($user)->post(route('practice.shipments.store'), shipmentWorkflowPayload([
        ['stock_transaction_id' => $outbound->id, 'quantity' => 1],
    ]))->assertSessionHasNoErrors();
    $shipment = Shipment::where('workspace_id', $workspace->id)->sole();
    $url = route('practice.shipments.print', $shipment);

    $this->get($url)->assertInertia(fn (Assert $page) => $page->where('shipment.sender_name', null));
    $this->patch($url, ['sender_name' => 'Mira', 'recipient_address' => 'Jalan Melati 5', 'status' => 'received'])
        ->assertRedirect($url)->assertSessionHasNoErrors();
    $this->get($url)->assertInertia(fn (Assert $page) => $page
        ->where('shipment.sender_name', 'Mira')
        ->where('shipment.recipient_address', 'Jalan Melati 5')
        ->where('shipment.status', 'scheduled'));

    $this->actingAs(User::factory()->create())->patch($url, ['sender_name' => []])->assertNotFound();
});

test('multiple shipments on the same date get sequential shipment numbers', function () {
    $user = User::factory()->create();
    $workspace = app(WorkspaceService::class)->getOrCreateForUser($user);
    $product = createWorkflowProduct($workspace);
    $payload = [
        ...shipmentWorkflowPayload([['product_id' => $product->id, 'quantity' => 1]]),
        'shipment_type' => 'import',
        'shipping_date' => '2026-10-23',
        'estimated_arrival_date' => '2026-10-25',
    ];
    $this->actingAs($user);

    $this->post(route('practice.shipments.store'), $payload)->assertRedirect()->assertSessionHasNoErrors();
    $this->post(route('practice.shipments.store'), [
        ...$payload,
        'idempotency_key' => (string) Str::uuid(),
    ])->assertRedirect()->assertSessionHasNoErrors();

    $this->get(route('practice.shipments.index'))->assertInertia(fn (Assert $page) => $page
        ->has('shipments.data', 2)
        ->where('shipments.data.0.shipment_number', 'KRM-20261023-0002')
        ->where('shipments.data.1.shipment_number', 'KRM-20261023-0001'));
});

test('every report exports a real XLSX archive', function (string $tab) {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->get(route('practice.reports.export', ['tab' => $tab]));

    $response->assertOk()->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect($response->streamedContent())->toStartWith('PK');
})->with(['products', 'inbound', 'outbound', 'stock', 'shipments']);
