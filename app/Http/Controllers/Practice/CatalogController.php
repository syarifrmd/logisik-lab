<?php

namespace App\Http\Controllers\Practice;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    use ResolvesWorkspace;

    private const int MAX_BROCHURE_PRODUCTS = 60;

    /**
     * Display the product catalog for the practice workspace (FR-08).
     */
    public function index(Request $request): Response
    {
        $workspace = $this->workspace($request);

        $perPage = (int) $request->input('per_page', 10);
        if (! in_array($perPage, [10, 25, 50], true)) {
            $perPage = 10;
        }

        $products = Product::where('workspace_id', $workspace->id)
            ->whereNull('archived_at')
            ->when($request->input('search'), function ($query, $search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%");
                });
            })
            ->when($request->input('category'), function ($query, $category): void {
                $query->where('category', $category);
            })
            ->orderBy('name', 'asc')
            ->paginate($perPage)
            ->appends($request->only(['search', 'category', 'per_page']));

        $categories = Product::where('workspace_id', $workspace->id)
            ->whereNull('archived_at')
            ->distinct()
            ->pluck('category')
            ->toArray();

        return Inertia::render('practice/catalog/index', [
            'products' => $products,
            'categories' => $categories,
            'filters' => $request->only(['search', 'category', 'per_page']),
            'selectedProducts' => $this->selectedProducts($request, $workspace->id),
            'selectionLimit' => self::MAX_BROCHURE_PRODUCTS,
        ]);
    }

    /**
     * Display the brochure generator for the selected products.
     */
    public function brochure(Request $request): Response
    {
        $workspace = $this->workspace($request);

        return Inertia::render('practice/catalog/brochure', [
            'products' => $this->selectedProducts($request, $workspace->id),
            'filters' => $request->only(['search', 'category', 'per_page', 'page']),
        ]);
    }

    /** @return Collection<int, Product> */
    private function selectedProducts(Request $request, int $workspaceId): Collection
    {
        $productIds = collect((array) $request->query('products', []))
            ->map(fn (mixed $id): int|false => filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]))
            ->filter(fn (int|false $id): bool => $id !== false)
            ->unique()
            ->take(self::MAX_BROCHURE_PRODUCTS)
            ->values();
        $positions = array_flip($productIds->all());

        return Product::where('workspace_id', $workspaceId)
            ->whereNull('archived_at')
            ->whereIn('id', $productIds)
            ->get([
                'id', 'code', 'name', 'category', 'specification', 'base_unit',
                'selling_price', 'photo_path', 'stock_good',
            ])
            ->sortBy(fn (Product $product): int => $positions[$product->id])
            ->values();
    }
}
