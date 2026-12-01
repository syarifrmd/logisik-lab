import { Link, useForm, usePage } from '@inertiajs/react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import { useState } from 'react';
import ProductPhotoField from '@/components/practice/product-photo-field';
import { RupiahInput } from '@/components/practice/rupiah-input';
import PracticeLayout from '@/layouts/practice/practice-layout';
import type { Product } from '@/types';
import practice from '@/routes/practice';

type Props = {
    product: Product;
    categories: string[];
};

type FormData = {
    name: string;
    category: string;
    specification: string;
    base_unit: string;
    cost_price: string;
    selling_price: string;
    stock_good: string;
    stock_damaged: string;
    photo: File | null;
    _method: string;
};

export default function ProductEdit({ product, categories }: Props) {
    const { errors } = usePage().props as { errors: Record<string, string> };
    const { data, setData, post, processing } = useForm<FormData>({
        name: product.name,
        category: product.category,
        specification: product.specification ?? '',
        base_unit: product.base_unit,
        cost_price: product.cost_price,
        selling_price: product.selling_price,
        stock_good: String(product.stock_good),
        stock_damaged: String(product.stock_damaged),
        photo: null,
        _method: 'PUT',
    });

    const [categoryInput, setCategoryInput] = useState(product.category);
    const [showCatList, setShowCatList] = useState(false);
    const [preparingPhoto, setPreparingPhoto] = useState(false);

    const filteredCats = categories.filter(
        (c) => c.toLowerCase().includes(categoryInput.toLowerCase()) && c !== categoryInput,
    );

    function handleCategoryInput(val: string) {
        setCategoryInput(val);
        setData('category', val);
        setShowCatList(true);
    }

    function selectCategory(cat: string) {
        setData('category', cat);
        setCategoryInput(cat);
        setShowCatList(false);
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (preparingPhoto || processing) return;
        post(practice.products.update.url({ product: product.id }), { forceFormData: true });
    }

    return (
        <PracticeLayout title={`Edit: ${product.name}`}>
            <div className="mx-auto max-w-3xl space-y-4">
                <div className="flex items-center gap-2">
                    <Link href={practice.products.show.url({ product: product.id })} className="rounded-lg p-1.5 hover:bg-muted">
                        <ChevronLeft className="h-5 w-5" />
                    </Link>
                    <h1 className="flex-1 truncate text-lg font-bold">Edit Barang</h1>
                    <span className="text-xs text-muted-foreground">{product.code}</span>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4" encType="multipart/form-data">
                    {/* Info Dasar */}
                    <section className="space-y-3 rounded-lg border bg-card p-4 sm:p-5">
                        <h2 className="text-base font-semibold">Info Dasar</h2>

                        <Field label="Nama Barang *" error={errors.name}>
                            <input
                                type="text"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                className={inputClass(errors.name)}
                                required
                            />
                        </Field>

                        <Field label="Kategori *" error={errors.category}>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={categoryInput}
                                    onChange={(e) => handleCategoryInput(e.target.value)}
                                    onFocus={() => setShowCatList(true)}
                                    onBlur={() => setTimeout(() => setShowCatList(false), 150)}
                                    className={inputClass(errors.category)}
                                    required
                                />
                                {showCatList && filteredCats.length > 0 && (
                                    <ul className="absolute z-10 mt-1 w-full rounded-xl border border-border bg-card shadow-lg">
                                        {filteredCats.map((c) => (
                                            <li key={c}>
                                                <button type="button" onMouseDown={() => selectCategory(c)} className="w-full px-4 py-2.5 text-left text-sm hover:bg-muted">
                                                    {c}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </Field>

                        <Field label="Satuan Dasar *" error={errors.base_unit}>
                            <input
                                type="text"
                                value={data.base_unit}
                                onChange={(e) => setData('base_unit', e.target.value)}
                                className={inputClass(errors.base_unit)}
                                required
                            />
                        </Field>

                        <Field label="Spesifikasi" error={errors.specification}>
                            <textarea
                                value={data.specification}
                                onChange={(e) => setData('specification', e.target.value)}
                                rows={2}
                                className={inputClass(errors.specification)}
                            />
                        </Field>
                    </section>

                    {/* Stok */}
                    <section className="space-y-3 rounded-lg border bg-card p-4 sm:p-5">
                        <h2 className="text-base font-semibold">Stok</h2>
                        <p className="border-l-2 border-primary/40 bg-muted px-3 py-2 text-sm text-muted-foreground">
                            Perubahan stok manual sebaiknya dilakukan setelah memastikan jumlah fisik barang.
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Stok Baik *" error={errors.stock_good}>
                                <input type="number" min="0" step="1" value={data.stock_good} onChange={(e) => setData('stock_good', e.target.value)} className={inputClass(errors.stock_good)} required />
                            </Field>
                            <Field label="Stok Rusak *" error={errors.stock_damaged}>
                                <input type="number" min="0" step="1" value={data.stock_damaged} onChange={(e) => setData('stock_damaged', e.target.value)} className={inputClass(errors.stock_damaged)} required />
                            </Field>
                        </div>
                    </section>

                    {/* Harga */}
                    <section className="space-y-3 rounded-lg border bg-card p-4 sm:p-5">
                        <h2 className="text-base font-semibold">Harga</h2>
                        <p className="border-l-2 border-primary/40 bg-muted px-3 py-2 text-sm text-muted-foreground">
                            Harga baru berlaku untuk transaksi berikutnya.
                        </p>

                        <Field label="Harga Pokok (HPP) *" error={errors.cost_price}>
                            <RupiahInput
                                label="Harga pokok"
                                value={data.cost_price}
                                onChange={(value) => setData('cost_price', value)}
                                invalid={Boolean(errors.cost_price)}
                                required
                            />
                        </Field>

                        <Field label="Harga Jual *" error={errors.selling_price}>
                            <RupiahInput
                                label="Harga jual"
                                value={data.selling_price}
                                onChange={(value) => setData('selling_price', value)}
                                invalid={Boolean(errors.selling_price)}
                                required
                            />
                        </Field>
                    </section>

                    {/* Foto */}
                    <section className="space-y-3 rounded-lg border bg-card p-4 sm:p-5">
                        <h2 className="text-base font-semibold">Ganti Foto (Opsional)</h2>
                        <ProductPhotoField
                            value={data.photo}
                            onChange={(file) => setData('photo', file)}
                            onProcessingChange={setPreparingPhoto}
                            preparing={preparingPhoto}
                            existingUrl={product.photo_url}
                            serverError={errors.photo}
                            disabled={processing}
                        />
                    </section>

                    <button
                        type="submit"
                        disabled={processing || preparingPhoto}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 text-base font-semibold text-primary-foreground disabled:opacity-60"
                    >
                        {processing && <Loader2 className="h-4 w-4 animate-spin" />}
                        Simpan Perubahan
                    </button>
                    <div className="pb-4" />
                </form>
            </div>
        </PracticeLayout>
    );
}

function inputClass(error?: string) {
    return `w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 ${
        error ? 'border-destructive focus:ring-destructive' : 'border-border focus:border-primary focus:ring-primary'
    } bg-background`;
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
    return (
        <div className="space-y-1">
            <label className="block text-sm font-medium text-foreground">{label}</label>
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
            {children}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
