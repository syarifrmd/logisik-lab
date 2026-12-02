import { Link, router, useRemember } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    ImageOff,
    LayoutTemplate,
    Search,
    X,
} from 'lucide-react';
import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import PracticeLayout from '@/layouts/practice/practice-layout';
import type { BrochureProduct } from '@/lib/catalog-brochure';
import { formatRp } from '@/lib/format';
import { index as barcodeIndex } from '@/routes/practice/barcode';
import { brochure, index } from '@/routes/practice/catalog';
import { show as showProduct } from '@/routes/practice/products';
import type { Paginated, Product } from '@/types';

type Props = {
    products: Paginated<Product>;
    categories: string[];
    filters: { search?: string; category?: string; per_page?: number };
    selectedProducts: BrochureProduct[];
    selectionLimit: number;
};

export default function CatalogIndex({
    products,
    categories,
    filters,
    selectedProducts,
    selectionLimit,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [selected, setSelected] = useRemember(
        selectedProducts,
        'catalog:selection',
    );
    const [details, setDetails] = useState<Product | null>(null);
    const searchId = useId();
    const categoryId = useId();
    const selectedIds = selected.map(({ id }) => id);
    const allVisibleSelected =
        products.data.length > 0 &&
        products.data.every(({ id }) => selectedIds.includes(id));
    const atLimit = selected.length >= selectionLimit;
    const remaining = Math.max(0, selectionLimit - selected.length);
    const unselectedOnPage = products.data.filter(
        ({ id }) => !selectedIds.includes(id),
    ).length;
    const query = {
        ...filters,
        page: products.current_page > 1 ? products.current_page : undefined,
        products: selectedIds,
    };

    function toggleProduct(product: BrochureProduct) {
        setSelected((current) =>
            current.some(({ id }) => id === product.id)
                ? current.filter(({ id }) => id !== product.id)
                : [...current, product].slice(0, selectionLimit),
        );
    }

    function togglePage() {
        const visibleIds = products.data.map(({ id }) => id);
        setSelected((current) => {
            const currentIds = new Set(current.map(({ id }) => id));
            if (visibleIds.every((id) => currentIds.has(id))) {
                return current.filter(({ id }) => !visibleIds.includes(id));
            }
            return [
                ...current,
                ...products.data.filter(({ id }) => !currentIds.has(id)),
            ].slice(0, selectionLimit);
        });
    }

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const category = new FormData(event.currentTarget).get('category');
        visit(1, search.trim(), typeof category === 'string' ? category : '');
    }

    function visit(
        page: number,
        keyword = filters.search,
        category = filters.category,
    ) {
        router.get(
            index.url({
                query: {
                    ...query,
                    page: page === 1 ? undefined : page,
                    search: keyword || undefined,
                    category: category || undefined,
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    }

    return (
        <PracticeLayout title="Katalog Barang">
            <header className="mb-5 border-b pb-4">
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                    Katalog Barang
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Pilih barang dari ruang praktikmu untuk membuat brosur.
                </p>
            </header>

            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
                <section
                    aria-label="Daftar barang"
                    className="min-w-0 space-y-4"
                >
                    <form
                        onSubmit={applyFilters}
                        className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(8rem,12rem)_auto]"
                    >
                        <div className="relative">
                            <label htmlFor={searchId} className="sr-only">
                                Cari barang
                            </label>
                            <Search
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                            />
                            <input
                                id={searchId}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama atau kode barang"
                                className="h-11 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-sm"
                            />
                        </div>
                        <label htmlFor={categoryId} className="sr-only">
                            Kategori barang
                        </label>
                        <select
                            key={filters.category ?? ''}
                            id={categoryId}
                            name="category"
                            defaultValue={filters.category ?? ''}
                            className="h-11 min-w-0 rounded-lg border border-input bg-card px-3 text-sm"
                        >
                            <option value="">Semua kategori</option>
                            {categories.map((category) => (
                                <option key={category}>{category}</option>
                            ))}
                        </select>
                        <Button
                            type="submit"
                            variant="outline"
                            className="min-h-11"
                        >
                            Terapkan filter
                        </Button>
                    </form>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-muted-foreground">
                            {products.total} barang ditemukan
                        </p>
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={togglePage}
                            disabled={
                                products.data.length === 0 ||
                                (atLimit && !allVisibleSelected)
                            }
                        >
                            {allVisibleSelected
                                ? 'Lepas pilihan halaman ini'
                                : atLimit
                                  ? 'Batas pilihan tercapai'
                                  : unselectedOnPage > remaining
                                    ? `Pilih ${remaining} barang lagi`
                                    : 'Pilih halaman ini'}
                        </Button>
                    </div>

                    {products.data.length === 0 ? (
                        <div className="rounded-lg border border-dashed p-8 text-center text-sm">
                            <p className="font-semibold">
                                Tidak ada barang ditemukan
                            </p>
                            <p className="mt-1 text-muted-foreground">
                                Ubah filter atau tambahkan barang ke ruang
                                praktik.
                            </p>
                        </div>
                    ) : (
                        <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                            {products.data.map((product) => {
                                const checked = selectedIds.includes(
                                    product.id,
                                );
                                return (
                                    <li
                                        key={product.id}
                                        className={`min-w-0 overflow-hidden rounded-xl border bg-card ${checked ? 'border-primary ring-1 ring-primary' : ''}`}
                                    >
                                        <button
                                            type="button"
                                            aria-pressed={checked}
                                            disabled={atLimit && !checked}
                                            onClick={() =>
                                                toggleProduct(product)
                                            }
                                            className="flex w-full gap-3 p-3 text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                                        >
                                            <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
                                                {product.photo_url ? (
                                                    <img
                                                        src={product.photo_url}
                                                        alt=""
                                                        loading="lazy"
                                                        className="size-full object-contain"
                                                    />
                                                ) : (
                                                    <ImageOff
                                                        aria-hidden="true"
                                                        className="size-5 text-muted-foreground"
                                                    />
                                                )}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-xs text-muted-foreground">
                                                    {product.code} ·{' '}
                                                    {product.category}
                                                </span>
                                                <span className="line-clamp-2 font-semibold wrap-anywhere">
                                                    {product.name}
                                                </span>
                                                <span className="block text-sm font-semibold">
                                                    {formatRp(
                                                        product.selling_price,
                                                    )}
                                                </span>
                                            </span>
                                            <span
                                                aria-hidden="true"
                                                className={`grid size-5 shrink-0 place-items-center rounded border ${checked ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}
                                            >
                                                {checked && (
                                                    <Check className="size-3.5" />
                                                )}
                                            </span>
                                        </button>
                                        <div className="flex flex-wrap items-center justify-between gap-1 border-t px-3 text-xs">
                                            <span className="text-muted-foreground">
                                                {product.stock_good > 0
                                                    ? 'Tersedia'
                                                    : 'Stok habis'}
                                            </span>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    setDetails(product)
                                                }
                                            >
                                                Lihat detail
                                                <span className="sr-only">
                                                    {' '}
                                                    {product.name}
                                                </span>
                                            </Button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {products.last_page > 1 && (
                        <nav
                            aria-label="Halaman katalog"
                            className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
                        >
                            <span className="text-sm text-muted-foreground">
                                Halaman {products.current_page} dari{' '}
                                {products.last_page}
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="outline"
                                    aria-label="Halaman sebelumnya"
                                    disabled={products.current_page === 1}
                                    onClick={() =>
                                        visit(products.current_page - 1)
                                    }
                                >
                                    <ArrowLeft />
                                </Button>
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="outline"
                                    aria-label="Halaman berikutnya"
                                    disabled={
                                        products.current_page ===
                                        products.last_page
                                    }
                                    onClick={() =>
                                        visit(products.current_page + 1)
                                    }
                                >
                                    <ArrowRight />
                                </Button>
                            </div>
                        </nav>
                    )}
                </section>

                <aside
                    aria-label="Pilihan brosur"
                    className="sticky top-14 z-10 order-first overflow-hidden rounded-xl border bg-card lg:top-4 xl:top-6 xl:order-none"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/60 p-3 sm:p-4">
                        <div className="min-w-0">
                            <h2 className="font-semibold">Pilihan brosur</h2>
                            <p
                                role="status"
                                className="text-xs text-muted-foreground"
                            >
                                {selected.length} barang dipilih
                                {atLimit
                                    ? ` · Batas ${selectionLimit} barang`
                                    : ''}
                            </p>
                        </div>
                        {selected.length ? (
                            <Button asChild className="min-h-11">
                                <Link href={brochure.url({ query })}>
                                    <LayoutTemplate aria-hidden="true" /> Buat
                                    brosur
                                </Link>
                            </Button>
                        ) : (
                            <Button type="button" disabled className="min-h-11">
                                <LayoutTemplate aria-hidden="true" /> Buat
                                brosur
                            </Button>
                        )}
                    </div>
                    {selected.length > 0 && (
                        <details className="border-t px-3 py-2 sm:px-4">
                            <summary className="cursor-pointer py-1 text-sm font-medium">
                                Tinjau barang terpilih
                            </summary>
                            <ul className="max-h-56 divide-y overflow-y-auto">
                                {selected.map((product) => (
                                    <li
                                        key={product.id}
                                        className="flex items-center justify-between gap-2"
                                    >
                                        <span className="min-w-0 py-2 text-sm wrap-anywhere">
                                            {product.name}
                                        </span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            aria-label={`Lepas ${product.name}`}
                                            onClick={() =>
                                                toggleProduct(product)
                                            }
                                        >
                                            <X />
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setSelected([])}
                            >
                                Kosongkan pilihan
                            </Button>
                        </details>
                    )}
                </aside>
            </div>

            <Dialog
                open={details !== null}
                onOpenChange={(open) => {
                    if (!open) setDetails(null);
                }}
            >
                {details && (
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{details.name}</DialogTitle>
                            <DialogDescription>
                                {details.code} · {details.category}
                            </DialogDescription>
                        </DialogHeader>
                        {details.photo_url && (
                            <img
                                src={details.photo_url}
                                alt={details.name}
                                className="max-h-56 w-full rounded-md bg-muted object-contain"
                            />
                        )}
                        {details.specification && (
                            <p className="text-sm wrap-anywhere">
                                {details.specification}
                            </p>
                        )}
                        <p className="text-sm">
                            {formatRp(details.selling_price)} per{' '}
                            {details.base_unit} · Stok tersedia{' '}
                            {details.stock_good}
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={
                                atLimit && !selectedIds.includes(details.id)
                            }
                            onClick={() => toggleProduct(details)}
                        >
                            {selectedIds.includes(details.id)
                                ? 'Lepas dari brosur'
                                : 'Pilih untuk brosur'}
                        </Button>
                        <div className="grid grid-cols-2 gap-2">
                            <Button
                                asChild
                                variant="outline"
                                className="h-auto min-h-11 whitespace-normal"
                            >
                                <Link
                                    href={showProduct.url({
                                        product: details.id,
                                    })}
                                >
                                    Detail barang
                                </Link>
                            </Button>
                            <Button
                                asChild
                                variant="outline"
                                className="h-auto min-h-11 whitespace-normal"
                            >
                                <Link
                                    href={barcodeIndex.url({
                                        query: { code: details.code },
                                    })}
                                >
                                    Cetak barcode
                                </Link>
                            </Button>
                        </div>
                    </DialogContent>
                )}
            </Dialog>
        </PracticeLayout>
    );
}
