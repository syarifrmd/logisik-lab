import { Link, useForm, usePage } from '@inertiajs/react';
import { ChevronLeft, Loader2, Camera } from 'lucide-react';
import { useState } from 'react';
import { RupiahInput } from '@/components/practice/rupiah-input';
import PracticeLayout from '@/layouts/practice/practice-layout';
import BarcodeScannerModal from '@/components/practice/barcode-scanner-modal';
import { formatRp, generateUuid } from '@/lib/format';
import type { Product } from '@/types';
import practice from '@/routes/practice';

type Props = {
    products: Product[];
    receivedItem: {
        shipment_id: number;
        shipment_number: string;
        received_date: string | null;
        supplier: string;
        product_id: number;
        quantity: number;
        stock_condition: 'good' | 'damaged';
    } | null;
};

type FormData = {
    product_id: string;
    transaction_date: string;
    external_document_number: string;
    supplier: string;
    stock_condition: 'good' | 'damaged';
    storage_location: string;
    quantity: string;
    unit_price: string;
    notes: string;
    idempotency_key: string;
};

export default function InboundCreate({ products, receivedItem }: Props) {
    const { props, url } = usePage();
    const { errors } = props as { errors: Record<string, string> };
    const preselectedId = receivedItem
        ? String(receivedItem.product_id)
        : new URLSearchParams(url.split('?')[1]).get('product_id') ?? '';
    const preselectedProduct = products.find((product) => String(product.id) === preselectedId);
    const [scannerOpen, setScannerOpen] = useState(false);

    const { data, setData, post, processing } = useForm<FormData>({
        product_id: preselectedId,
        transaction_date: receivedItem?.received_date ?? new Date().toISOString().slice(0, 10),
        external_document_number: receivedItem?.shipment_number ?? '',
        supplier: receivedItem?.supplier ?? '',
        stock_condition: receivedItem?.stock_condition ?? 'good',
        storage_location: '',
        quantity: receivedItem ? String(receivedItem.quantity) : '',
        unit_price: preselectedProduct?.cost_price ?? '',
        notes: '',
        idempotency_key: generateUuid(),
    });

    const selectedProduct = products.find((p) => String(p.id) === data.product_id);

    const totalAmount =
        data.quantity && data.unit_price
            ? parseInt(data.quantity) * parseFloat(data.unit_price)
            : 0;

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        post(practice.inbound.store.url());
    }

    return (
        <PracticeLayout title="Catat Barang Masuk">
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <Link href={practice.inbound.index.url()} aria-label="Kembali ke Barang Masuk" className="grid size-11 shrink-0 place-items-center rounded-lg border bg-card hover:bg-muted">
                        <ChevronLeft className="h-5 w-5" />
                    </Link>
                    <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Catat Barang Masuk</h1>
                </div>

                {receivedItem && (
                    <div className="rounded-xl border bg-muted/70 p-4 text-sm">
                        <p className="font-semibold">
                            Pengiriman impor{' '}
                            <Link href={practice.shipments.show.url(receivedItem.shipment_id)} className="text-primary underline underline-offset-4">
                                {receivedItem.shipment_number}
                            </Link>
                        </p>
                        <p className="mt-1 text-muted-foreground">Periksa barang yang diterima dan isi lokasi penyimpanan sebelum menyimpan.</p>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="grid items-start gap-4 xl:grid-cols-2">
                    {/* Pilih Barang */}
                    <section className="space-y-3 rounded-xl border bg-card p-4 xl:col-span-2">
                        <h2 className="text-base font-semibold">Pilih barang</h2>

                        <Field label="Barang *" htmlFor="inbound-product" error={errors.product_id}>
                            <div className="flex gap-2">
                                <select
                                    id="inbound-product"
                                    value={data.product_id}
                                    onChange={(e) => {
                                        const productId = e.target.value;
                                        const product = products.find((item) => String(item.id) === productId);
                                        setData((prev) => ({ ...prev, product_id: productId, unit_price: product?.cost_price ?? '' }));
                                    }}
                                    className={`${selectClass(errors.product_id)} min-w-0 flex-1`}
                                    required
                                >
                                    <option value="">-- Pilih Barang --</option>
                                    {products.map((p) => (
                                        <option key={p.id} value={String(p.id)}>
                                            {p.code} · {p.name} ({p.base_unit})
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={() => setScannerOpen(true)}
                                    className="flex items-center gap-1.5 rounded-xl bg-primary/10 hover:bg-primary hover:text-primary-foreground px-3 py-2 text-xs font-semibold text-primary transition-all active:scale-[0.98]"
                                    aria-label="Pindai Barcode"
                                >
                                    <Camera className="h-4 w-4" />
                                    <span className="hidden sm:inline">Pindai</span>
                                </button>
                            </div>
                        </Field>

                        {selectedProduct && (
                            <div className="rounded-xl bg-teal-50 px-3 py-2 text-xs space-y-0.5">
                                <p className="font-medium text-teal-800">{selectedProduct.name}</p>
                                <p className="text-teal-600">Stok saat ini: {selectedProduct.stock_good} baik · {selectedProduct.stock_damaged} rusak</p>
                                <p className="text-teal-600">HPP: {formatRp(selectedProduct.cost_price)}</p>
                            </div>
                        )}
                    </section>

                    {/* Detail Transaksi */}
                    <section className="space-y-3 rounded-xl border bg-card p-4">
                        <h2 className="text-base font-semibold">Detail penerimaan</h2>

                        <Field label="Tanggal Masuk *" htmlFor="inbound-date" error={errors.transaction_date}>
                            <input
                                id="inbound-date"
                                type="date"
                                value={data.transaction_date}
                                onChange={(e) => setData('transaction_date', e.target.value)}
                                max={new Date().toISOString().slice(0, 10)}
                                className={inputClass(errors.transaction_date)}
                                required
                            />
                        </Field>

                        <Field label="Nomor dokumen atau referensi *" htmlFor="inbound-reference" error={errors.external_document_number}>
                            <input
                                id="inbound-reference"
                                type="text"
                                value={data.external_document_number}
                                onChange={(e) => setData('external_document_number', e.target.value)}
                                placeholder="Contoh: SJ-001/X/2026"
                                className={inputClass(errors.external_document_number)}
                                required
                            />
                        </Field>

                        <Field label="Supplier *" htmlFor="inbound-supplier" error={errors.supplier}>
                            <input
                                id="inbound-supplier"
                                type="text"
                                value={data.supplier}
                                onChange={(e) => setData('supplier', e.target.value)}
                                placeholder="Nama supplier / pemasok"
                                className={inputClass(errors.supplier)}
                                required
                            />
                        </Field>

                        <Field label="Lokasi Penyimpanan *" htmlFor="inbound-storage" error={errors.storage_location}>
                            <input
                                id="inbound-storage"
                                type="text"
                                value={data.storage_location}
                                onChange={(e) => setData('storage_location', e.target.value)}
                                placeholder="Contoh: Gudang A, Rak 3"
                                className={inputClass(errors.storage_location)}
                                required
                            />
                        </Field>

                        <Field label="Kondisi Barang *" error={errors.stock_condition}>
                            <div className="flex gap-2">
                                {([
                                    { value: 'good', label: '✅ Baik' },
                                    { value: 'damaged', label: '⚠️ Rusak' },
                                ] as const).map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        aria-pressed={data.stock_condition === opt.value}
                                        onClick={() => setData('stock_condition', opt.value)}
                                        className={`flex-1 rounded-xl border py-2.5 text-sm font-medium transition-colors ${
                                            data.stock_condition === opt.value
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-border text-muted-foreground'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </Field>
                    </section>

                    {/* Jumlah & Harga */}
                    <section className="space-y-3 rounded-xl border bg-card p-4">
                        <h2 className="text-base font-semibold">Jumlah dan harga</h2>

                        <div className="grid grid-cols-2 gap-3">
                            <Field label={`Jumlah (${selectedProduct?.base_unit ?? 'unit'}) *`} htmlFor="inbound-quantity" error={errors.quantity}>
                                <input
                                    id="inbound-quantity"
                                    type="number"
                                    inputMode="numeric"
                                    min="1"
                                    step="1"
                                    value={data.quantity}
                                    onChange={(e) => setData('quantity', e.target.value)}
                                    placeholder="0"
                                    className={inputClass(errors.quantity)}
                                    required
                                />
                            </Field>

                            <Field label="Harga Satuan *" htmlFor="inbound-price" error={errors.unit_price}>
                                <RupiahInput
                                    label="Harga satuan"
                                    id="inbound-price"
                                    value={data.unit_price}
                                    onChange={(value) => setData('unit_price', value)}
                                    invalid={Boolean(errors.unit_price)}
                                    required
                                />
                            </Field>
                        </div>

                        {/* Total preview */}
                        {totalAmount > 0 && (
                            <div className="flex items-center justify-between rounded-xl bg-teal-50 px-4 py-3">
                                <span className="text-sm text-teal-700">Total</span>
                                <span className="text-base font-bold text-teal-700">{formatRp(totalAmount)}</span>
                            </div>
                        )}

                        <Field label="Catatan" htmlFor="inbound-notes" error={errors.notes}>
                            <textarea
                                id="inbound-notes"
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                                rows={2}
                                placeholder="Catatan tambahan (opsional)"
                                className={inputClass(errors.notes)}
                            />
                        </Field>
                    </section>

                    {errors.stock && (
                        <div className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive xl:col-span-2">
                            {errors.stock}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={processing}
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-base font-semibold text-primary-foreground disabled:opacity-60 xl:col-span-2 xl:w-auto xl:justify-self-end"
                    >
                        {processing && <Loader2 className="h-4 w-4 animate-spin" />}
                        Simpan Barang Masuk
                    </button>
                </form>

                <BarcodeScannerModal
                    open={scannerOpen}
                    onClose={() => setScannerOpen(false)}
                    onSelectProduct={(scanned) => {
                        setData((prev) => ({
                            ...prev,
                            product_id: String(scanned.id),
                            unit_price: String(scanned.cost_price),
                        }));
                    }}
                    title="Pindai Barang Masuk"
                />
            </div>
        </PracticeLayout>
    );
}

function inputClass(error?: string) {
    return `w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 ${
        error ? 'border-destructive focus:ring-destructive' : 'border-border focus:border-primary focus:ring-primary'
    } bg-background`;
}

function selectClass(error?: string) {
    return `w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 ${
        error ? 'border-destructive focus:ring-destructive' : 'border-border focus:border-primary focus:ring-primary'
    } bg-background`;
}

function Field({ label, htmlFor, hint, error, children }: { label: string; htmlFor?: string; hint?: string; error?: string; children: React.ReactNode }) {
    return (
        <div className="space-y-1">
            {htmlFor ? <label htmlFor={htmlFor} className="block text-sm font-medium text-foreground">{label}</label> : <p className="text-sm font-medium text-foreground">{label}</p>}
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
            {children}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
