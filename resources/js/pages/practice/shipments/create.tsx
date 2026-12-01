import { Link, useForm, usePage } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    Truck,
    Ship,
    Plane,
    CheckCircle2,
    Loader2,
    Trash2,
    Search,
    Plus,
} from 'lucide-react';
import { useState } from 'react';
import { RupiahInput } from '@/components/practice/rupiah-input';
import { ShipmentContactsFields } from '@/components/practice/shipment-contacts-fields';
import PracticeLayout from '@/layouts/practice/practice-layout';
import { formatDate, formatRp, generateUuid } from '@/lib/format';
import type { Product, StockTransaction } from '@/types';
import practice from '@/routes/practice';

type AvailableTransaction = {
    id: number;
    type: StockTransaction['type'];
    transaction_number: string;
    transaction_date: string;
    recipient: string | null;
    supplier: string | null;
    remaining: number;
    product_snapshot: {
        code: string;
        name: string;
        category: string;
        base_unit: string;
    };
    stock_condition: 'good' | 'damaged';
};

type Props = {
    availableTransactions: AvailableTransaction[];
    products: Array<
        Pick<
            Product,
            'id' | 'code' | 'name' | 'category' | 'base_unit' | 'stock_good'
        >
    >;
    initialTransactionId: number | null;
};

type ItemInput = {
    stock_transaction_id?: number;
    product_id?: number;
    quantity: string;
    stock_condition?: 'good' | 'damaged';
    display_name?: string;
    display_code?: string;
    unit?: string;
    max_qty?: number;
    source: string;
};

const shipmentTypes: Array<{
    val: 'domestic' | 'export' | 'import';
    label: string;
}> = [
    { val: 'domestic', label: 'Domestik' },
    { val: 'export', label: 'Ekspor' },
    { val: 'import', label: 'Impor' },
];

const stepLabels = [
    'Moda dan rute',
    'Barang muatan',
    'Penanganan',
    'Jadwal dan resi',
    'Ringkasan',
];

const sourceLabels = {
    inbound: 'Barang Masuk',
    opening: 'Saldo Awal',
    outbound: 'Barang Keluar',
    master: 'Data Barang',
};
type SourceFilter = keyof typeof sourceLabels | 'all';

function createTransactionItem(transaction: AvailableTransaction): ItemInput {
    return {
        stock_transaction_id: transaction.id,
        quantity: String(transaction.remaining),
        stock_condition: transaction.stock_condition,
        display_name: transaction.product_snapshot.name,
        display_code: transaction.product_snapshot.code,
        unit: transaction.product_snapshot.base_unit,
        max_qty: transaction.remaining,
        source: `${sourceLabels[transaction.type]} · ${transaction.transaction_number}`,
    };
}

export default function ShipmentCreate({
    availableTransactions,
    products,
    initialTransactionId,
}: Props) {
    const { errors } = usePage().props as { errors: Record<string, string> };
    const [currentStep, setCurrentStep] = useState(1);
    const [stepError, setStepError] = useState('');
    const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
    const [sourceSearch, setSourceSearch] = useState('');
    const initialTransaction = availableTransactions.find(
        (transaction) => transaction.id === initialTransactionId,
    );

    const { data, setData, post, processing } = useForm({
        idempotency_key: generateUuid(),
        shipment_type: 'domestic' as 'domestic' | 'export' | 'import',
        origin: initialTransaction?.supplier ?? '',
        destination: initialTransaction?.recipient ?? '',
        sender_name: initialTransaction?.supplier ?? '',
        sender_address: '',
        sender_phone: '',
        recipient_name: initialTransaction?.recipient ?? '',
        recipient_address: '',
        recipient_phone: '',
        origin_country: 'Indonesia',
        destination_country: 'Indonesia',
        incoterms: '',
        customs_document_type: '',
        customs_document_number: '',
        tariffs_and_taxes: '0',
        transport_mode: 'land' as 'land' | 'sea' | 'air',
        fleet_type: '',
        driver_name: '',
        carrier_service: '',
        tracking_number: '',
        mode_selection_reason: '',
        estimated_cost: '',
        cargo_type: 'general' as
            | 'general'
            | 'fragile'
            | 'liquid'
            | 'perishable'
            | 'other',
        cargo_type_details: '',
        total_weight_kg: '',
        volume_m3: '',
        packaging_type: 'box' as
            | 'box'
            | 'pallet'
            | 'crate'
            | 'container'
            | 'other',
        packaging_type_details: '',
        handling_instructions: '',
        special_notes: '',
        shipping_date: new Date().toISOString().slice(0, 10),
        estimated_arrival_date: new Date(Date.now() + 86400000 * 2)
            .toISOString()
            .slice(0, 10),
        items: initialTransaction
            ? [createTransactionItem(initialTransaction)]
            : ([] as ItemInput[]),
    });

    function addTransaction(transaction: AvailableTransaction) {
        setStepError('');
        setData((previous) => ({
            ...previous,
            origin: previous.origin || transaction.supplier || '',
            destination: previous.destination || transaction.recipient || '',
            items: [...previous.items, createTransactionItem(transaction)],
        }));
    }

    // Helper for adding an import product item
    function handleAddImportProduct(prodId: number) {
        const prod = products.find((p) => p.id === prodId);
        if (!prod) return;
        const exists = data.items.some((it) => it.product_id === prod.id);
        if (!exists) {
            setStepError('');
            setData('items', [
                ...data.items,
                {
                    product_id: prod.id,
                    stock_transaction_id: undefined,
                    quantity: '1',
                    stock_condition: 'good',
                    display_name: prod.name,
                    display_code: prod.code,
                    unit: prod.base_unit,
                    source: sourceLabels.master,
                },
            ]);
        }
    }

    function handleItemQtyChange(index: number, qtyStr: string) {
        setStepError('');
        setData(
            'items',
            data.items.map((item, position) =>
                position === index ? { ...item, quantity: qtyStr } : item,
            ),
        );
    }

    function handleRemoveItem(index: number) {
        setStepError('');
        setData(
            'items',
            data.items.filter((_, i) => i !== index),
        );
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (currentStep !== 5) return;
        post(practice.shipments.store.url(), {
            onError: (validationErrors) => {
                const field = Object.keys(validationErrors)[0];
                if (field === 'items' || field?.startsWith('items.')) {
                    setCurrentStep(2);
                } else if (
                    [
                        'cargo_type',
                        'cargo_type_details',
                        'total_weight_kg',
                        'volume_m3',
                        'packaging_type',
                        'packaging_type_details',
                        'handling_instructions',
                        'special_notes',
                    ].includes(field)
                ) {
                    setCurrentStep(3);
                } else if (
                    [
                        'shipping_date',
                        'estimated_arrival_date',
                        'driver_name',
                        'carrier_service',
                        'tracking_number',
                        'estimated_cost',
                    ].includes(field)
                ) {
                    setCurrentStep(4);
                } else if (field === 'store') {
                    setCurrentStep(2);
                } else if (field) {
                    setCurrentStep(1);
                }
            },
        });
    }

    const sourceFilters: Array<{ value: SourceFilter; label: string }> = [
        { value: 'all', label: 'Semua' },
        { value: 'inbound', label: sourceLabels.inbound },
        { value: 'opening', label: sourceLabels.opening },
        { value: 'outbound', label: sourceLabels.outbound },
    ];
    if (data.shipment_type === 'import')
        sourceFilters.push({ value: 'master', label: sourceLabels.master });

    const transactionSources = availableTransactions.map((transaction) => ({
        key: `tx-${transaction.id}`,
        type: transaction.type,
        reference: transaction.transaction_number,
        name: transaction.product_snapshot.name,
        code: transaction.product_snapshot.code,
        details: `Tersedia ${transaction.remaining} ${transaction.product_snapshot.base_unit} · ${transaction.stock_condition === 'good' ? 'Baik' : 'Rusak'} · ${formatDate(transaction.transaction_date)}`,
        selected: data.items.some(
            (item) => item.stock_transaction_id === transaction.id,
        ),
        select: () => addTransaction(transaction),
    }));
    const masterSources =
        data.shipment_type === 'import'
            ? products.map((product) => ({
                  key: `product-${product.id}`,
                  type: 'master' as const,
                  reference: product.code,
                  name: product.name,
                  code: product.code,
                  details: `${product.category} · ${product.base_unit}`,
                  selected: data.items.some(
                      (item) => item.product_id === product.id,
                  ),
                  select: () => handleAddImportProduct(product.id),
              }))
            : [];
    const searchTerm = sourceSearch.trim().toLocaleLowerCase('id-ID');
    const filteredSources = [...transactionSources, ...masterSources].filter(
        (source) =>
            (sourceFilter === 'all' || sourceFilter === source.type) &&
            [source.code, source.name, source.reference].some((text) =>
                text.toLocaleLowerCase('id-ID').includes(searchTerm),
            ),
    );

    return (
        <PracticeLayout title="Jadwalkan Pengiriman">
            <div className="mx-auto max-w-4xl space-y-4">
                {/* Header */}
                <div className="flex items-center gap-2">
                    <Link
                        href={practice.shipments.index.url()}
                        aria-label="Kembali ke Pengiriman"
                        className="grid size-11 shrink-0 place-items-center rounded-lg border bg-card hover:bg-muted"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">
                            Jadwalkan Pengiriman
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            Langkah {currentStep} dari 5
                        </p>
                    </div>
                </div>

                {/* 5-Step Indicator */}
                <ol
                    aria-label="Langkah pengiriman"
                    className="grid grid-cols-5 gap-1.5 rounded-xl border bg-card p-3 sm:gap-3"
                >
                    {stepLabels.map((label, index) => (
                        <li
                            key={label}
                            aria-current={
                                index + 1 === currentStep ? 'step' : undefined
                            }
                            className="min-w-0"
                        >
                            <span
                                className={`block h-1.5 rounded-full ${index + 1 <= currentStep ? 'bg-primary' : 'bg-muted'}`}
                            />
                            <span
                                className={`sr-only mt-2 text-xs font-medium sm:not-sr-only sm:block ${index + 1 === currentStep ? 'text-primary' : 'text-muted-foreground'}`}
                            >
                                {label}
                            </span>
                        </li>
                    ))}
                </ol>

                {/* Form Body */}
                <form onSubmit={handleSubmit} className="space-y-4">
                    {initialTransactionId && !initialTransaction && (
                        <p className="rounded-lg border bg-card p-3 text-sm text-muted-foreground">
                            Transaksi yang dibuka sudah tidak tersedia untuk
                            alokasi. Pilih sumber lain pada langkah Barang
                            muatan.
                        </p>
                    )}
                    {Object.keys(errors).length > 0 && (
                        <div
                            role="alert"
                            className="space-y-1 rounded-xl bg-destructive/10 p-3 text-xs text-destructive"
                        >
                            {Object.entries(errors).map(([field, message]) => (
                                <p key={field}>{message}</p>
                            ))}
                        </div>
                    )}
                    {/* STEP 1: Pemilihan Moda & Jenis */}
                    {currentStep === 1 && (
                        <div className="space-y-4 rounded-2xl bg-card p-4 shadow-sm">
                            <h2 className="text-sm font-bold text-foreground">
                                1. Pemilihan Moda & Rute
                            </h2>

                            {/* Shipment Type */}
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-muted-foreground">
                                    Jenis Pengiriman *
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {shipmentTypes.map((t) => (
                                        <button
                                            key={t.val}
                                            type="button"
                                            aria-pressed={
                                                data.shipment_type === t.val
                                            }
                                            onClick={() => {
                                                if (
                                                    data.shipment_type === t.val
                                                )
                                                    return;
                                                setSourceFilter('all');
                                                setData((prev) => ({
                                                    ...prev,
                                                    shipment_type: t.val,
                                                    items:
                                                        t.val === 'import'
                                                            ? prev.items
                                                            : prev.items.filter(
                                                                  (item) =>
                                                                      item.stock_transaction_id !==
                                                                      undefined,
                                                              ),
                                                    origin_country:
                                                        t.val === 'import'
                                                            ? ''
                                                            : 'Indonesia',
                                                    destination_country:
                                                        t.val === 'export'
                                                            ? ''
                                                            : 'Indonesia',
                                                }));
                                            }}
                                            className={`rounded-xl border py-2 text-xs font-bold transition-all ${
                                                data.shipment_type === t.val
                                                    ? 'border-primary bg-primary/10 text-primary'
                                                    : 'border-border text-muted-foreground hover:bg-muted'
                                            }`}
                                        >
                                            {t.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Transport Mode */}
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-muted-foreground">
                                    Moda Transportasi *
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {[
                                        {
                                            val: 'land',
                                            label: 'Darat',
                                            icon: Truck,
                                        },
                                        {
                                            val: 'sea',
                                            label: 'Laut',
                                            icon: Ship,
                                        },
                                        {
                                            val: 'air',
                                            label: 'Udara',
                                            icon: Plane,
                                        },
                                    ].map((m) => {
                                        const Icon = m.icon;
                                        return (
                                            <button
                                                key={m.val}
                                                type="button"
                                                onClick={() =>
                                                    setData(
                                                        'transport_mode',
                                                        m.val as any,
                                                    )
                                                }
                                                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition-all ${
                                                    data.transport_mode ===
                                                    m.val
                                                        ? 'border-primary bg-primary/10 text-primary'
                                                        : 'border-border text-muted-foreground hover:bg-muted'
                                                }`}
                                            >
                                                <Icon className="h-5 w-5" />
                                                <span>{m.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Origin & Destination */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <label
                                        htmlFor="shipment-origin"
                                        className="text-xs font-semibold text-muted-foreground"
                                    >
                                        Lokasi Asal *
                                    </label>
                                    <input
                                        id="shipment-origin"
                                        type="text"
                                        value={data.origin}
                                        onChange={(e) =>
                                            setData('origin', e.target.value)
                                        }
                                        className="w-full rounded-xl border border-input bg-background p-2.5 text-xs font-medium focus:border-primary focus:outline-none"
                                        placeholder="Misal: Gudang Cakung, Jakarta"
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label
                                        htmlFor="shipment-destination"
                                        className="text-xs font-semibold text-muted-foreground"
                                    >
                                        Lokasi Tujuan *
                                    </label>
                                    <input
                                        id="shipment-destination"
                                        type="text"
                                        value={data.destination}
                                        onChange={(e) =>
                                            setData(
                                                'destination',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-input bg-background p-2.5 text-xs font-medium focus:border-primary focus:outline-none"
                                        placeholder="Misal: Toko Mitra Jaya, Bandung"
                                        required
                                    />
                                </div>
                            </div>

                            <ShipmentContactsFields
                                contacts={data}
                                onChange={(field, value) =>
                                    setData(field, value)
                                }
                                errors={errors}
                            />

                            {/* Export / Import fields */}
                            {data.shipment_type !== 'domestic' && (
                                <div className="space-y-3 rounded-xl border border-border/60 bg-muted/40 p-3">
                                    <p className="text-xs font-bold text-foreground">
                                        Parameter Perdagangan Internasional
                                    </p>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="space-y-1">
                                            <label
                                                htmlFor="shipment-origin-country"
                                                className="text-[11px] text-muted-foreground"
                                            >
                                                Negara Asal
                                            </label>
                                            <input
                                                id="shipment-origin-country"
                                                type="text"
                                                value={data.origin_country}
                                                onChange={(e) =>
                                                    setData(
                                                        'origin_country',
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-lg border border-input bg-background p-2 text-xs"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label
                                                htmlFor="shipment-destination-country"
                                                className="text-[11px] text-muted-foreground"
                                            >
                                                Negara Tujuan
                                            </label>
                                            <input
                                                id="shipment-destination-country"
                                                type="text"
                                                value={data.destination_country}
                                                onChange={(e) =>
                                                    setData(
                                                        'destination_country',
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full rounded-lg border border-input bg-background p-2 text-xs"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="space-y-1">
                                            <label
                                                htmlFor="shipment-incoterms"
                                                className="text-[11px] text-muted-foreground"
                                            >
                                                Incoterms (opsional)
                                            </label>
                                            <input
                                                id="shipment-incoterms"
                                                type="text"
                                                value={data.incoterms}
                                                onChange={(e) =>
                                                    setData(
                                                        'incoterms',
                                                        e.target.value.toUpperCase(),
                                                    )
                                                }
                                                className="w-full rounded-lg border border-input bg-background p-2 font-mono text-xs uppercase"
                                                placeholder="FOB / CIF / EXW"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label
                                                htmlFor="shipment-tariffs-and-taxes"
                                                className="text-[11px] text-muted-foreground"
                                            >
                                                Estimasi Bea & Pajak (Rp)
                                            </label>
                                            <RupiahInput
                                                id="shipment-tariffs-and-taxes"
                                                label="Estimasi bea dan pajak"
                                                value={data.tariffs_and_taxes}
                                                onChange={(value) =>
                                                    setData(
                                                        'tariffs_and_taxes',
                                                        value,
                                                    )
                                                }
                                                invalid={Boolean(
                                                    errors.tariffs_and_taxes,
                                                )}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Fleet & Selection Reason */}
                            <div className="space-y-1">
                                <label
                                    htmlFor="shipment-fleet-type"
                                    className="text-xs font-semibold text-muted-foreground"
                                >
                                    Jenis Kendaraan / Armada *
                                </label>
                                <input
                                    id="shipment-fleet-type"
                                    type="text"
                                    value={data.fleet_type}
                                    onChange={(e) =>
                                        setData('fleet_type', e.target.value)
                                    }
                                    className="w-full rounded-xl border border-input bg-background p-2.5 text-xs font-medium focus:border-primary focus:outline-none"
                                    placeholder="Misal: Truk Fuso Box, Kapal Kontainer, Pesawat Kargo"
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label
                                    htmlFor="shipment-mode-selection-reason"
                                    className="text-xs font-semibold text-muted-foreground"
                                >
                                    Dasar Pemilihan Moda *
                                </label>
                                <textarea
                                    id="shipment-mode-selection-reason"
                                    value={data.mode_selection_reason}
                                    onChange={(e) =>
                                        setData(
                                            'mode_selection_reason',
                                            e.target.value,
                                        )
                                    }
                                    rows={2}
                                    className="w-full rounded-xl border border-input bg-background p-2.5 text-xs font-medium focus:border-primary focus:outline-none"
                                    placeholder="Jelaskan alasan memilih moda ini berdasarkan jarak, biaya, waktu tempuh, dan sifat barang."
                                    required
                                />
                            </div>
                        </div>
                    )}

                    {currentStep === 2 && (
                        <div className="space-y-4">
                            <div>
                                <h2 className="text-lg font-semibold">
                                    Pilih barang muatan
                                </h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Pilih sumber barang, lalu sesuaikan jumlah
                                    yang ikut pengiriman.
                                </p>
                            </div>
                            <div className="grid items-start gap-3 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                                <section
                                    aria-labelledby="source-heading"
                                    className="min-w-0 space-y-3 rounded-xl border bg-card p-4"
                                >
                                    <h3
                                        id="source-heading"
                                        className="font-semibold"
                                    >
                                        Sumber barang
                                    </h3>
                                    <div className="relative">
                                        <Search
                                            aria-hidden="true"
                                            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                        />
                                        <input
                                            type="search"
                                            aria-label="Cari sumber barang"
                                            placeholder="Cari nama, kode, atau nomor transaksi"
                                            value={sourceSearch}
                                            onChange={(event) =>
                                                setSourceSearch(
                                                    event.target.value,
                                                )
                                            }
                                            className="min-h-11 w-full rounded-lg border bg-background pr-3 pl-9 text-sm focus-visible:outline-2 focus-visible:outline-primary"
                                        />
                                    </div>
                                    <div
                                        role="group"
                                        aria-label="Filter sumber"
                                        className="flex flex-wrap gap-2"
                                    >
                                        {sourceFilters.map(
                                            ({ value, label }) => (
                                                <button
                                                    key={value}
                                                    type="button"
                                                    aria-pressed={
                                                        sourceFilter === value
                                                    }
                                                    onClick={() =>
                                                        setSourceFilter(value)
                                                    }
                                                    className={`min-h-10 rounded-lg border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary ${sourceFilter === value ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-muted'}`}
                                                >
                                                    {label}
                                                </button>
                                            ),
                                        )}
                                    </div>
                                    {filteredSources.length === 0 ? (
                                        <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                                            {sourceSearch.trim()
                                                ? 'Tidak ada barang yang cocok dengan pencarian ini.'
                                                : 'Belum ada barang yang bisa dipilih dari sumber ini.'}
                                        </p>
                                    ) : (
                                        <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
                                            {filteredSources.map((source) => (
                                                <li key={source.key}>
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            source.selected
                                                        }
                                                        onClick={source.select}
                                                        aria-label={
                                                            source.selected
                                                                ? `${source.name} sudah dipilih`
                                                                : `Tambah ${source.name} dari ${source.reference}`
                                                        }
                                                        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:bg-muted/60 disabled:text-muted-foreground"
                                                    >
                                                        <span className="min-w-0">
                                                            <span className="block text-sm font-semibold wrap-anywhere">
                                                                {source.name}
                                                            </span>
                                                            <span className="block text-xs wrap-anywhere text-muted-foreground">
                                                                {
                                                                    sourceLabels[
                                                                        source
                                                                            .type
                                                                    ]
                                                                }{' '}
                                                                ·{' '}
                                                                {
                                                                    source.reference
                                                                }
                                                            </span>
                                                            <span className="block text-xs wrap-anywhere text-muted-foreground">
                                                                {source.details}
                                                            </span>
                                                        </span>
                                                        <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
                                                            {source.selected ? (
                                                                'Dipilih'
                                                            ) : (
                                                                <>
                                                                    <Plus
                                                                        className="size-4"
                                                                        aria-hidden="true"
                                                                    />{' '}
                                                                    Tambah
                                                                </>
                                                            )}
                                                        </span>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </section>

                                <section
                                    aria-labelledby="selected-heading"
                                    className="min-w-0 space-y-3 rounded-xl border bg-card p-4"
                                >
                                    <h3
                                        id="selected-heading"
                                        className="font-semibold"
                                    >
                                        Muatan dipilih ({data.items.length})
                                    </h3>
                                    {data.items.length === 0 ? (
                                        <p className="text-sm text-muted-foreground">
                                            Barang yang ditambahkan tampil di
                                            sini.
                                        </p>
                                    ) : (
                                        <ul className="divide-y">
                                            {data.items.map((item, index) => (
                                                <li
                                                    key={
                                                        item.stock_transaction_id
                                                            ? `tx-${item.stock_transaction_id}`
                                                            : `product-${item.product_id}`
                                                    }
                                                    className="space-y-2 py-3"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-semibold wrap-anywhere">
                                                                {
                                                                    item.display_name
                                                                }
                                                            </p>
                                                            <p className="text-xs wrap-anywhere text-muted-foreground">
                                                                {item.source}
                                                            </p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleRemoveItem(
                                                                    index,
                                                                )
                                                            }
                                                            aria-label={`Hapus ${item.display_name}`}
                                                            className="grid size-10 shrink-0 place-items-center rounded-lg text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-primary"
                                                        >
                                                            <Trash2
                                                                className="size-4"
                                                                aria-hidden="true"
                                                            />
                                                        </button>
                                                    </div>
                                                    <label className="flex flex-wrap items-center gap-2 text-sm">
                                                        Jumlah ({item.unit})
                                                        <input
                                                            type="number"
                                                            inputMode="numeric"
                                                            min="1"
                                                            max={item.max_qty}
                                                            step="1"
                                                            required
                                                            value={
                                                                item.quantity
                                                            }
                                                            onChange={(event) =>
                                                                handleItemQtyChange(
                                                                    index,
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            aria-label={`Jumlah ${item.display_name}`}
                                                            className="min-h-11 w-24 rounded-lg border bg-background px-2 tabular-nums focus-visible:outline-2 focus-visible:outline-primary"
                                                        />
                                                        {item.max_qty !==
                                                            undefined && (
                                                            <span className="text-xs text-muted-foreground">
                                                                Maks.{' '}
                                                                {item.max_qty}
                                                            </span>
                                                        )}
                                                    </label>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </section>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: Penanganan Muatan */}
                    {currentStep === 3 && (
                        <div className="space-y-4 rounded-2xl bg-card p-4 shadow-sm">
                            <h2 className="text-sm font-bold text-foreground">
                                3. Penanganan Muatan
                            </h2>

                            {/* Cargo Type */}
                            <div className="space-y-1">
                                <label
                                    htmlFor="shipment-cargo-type"
                                    className="text-xs font-semibold text-muted-foreground"
                                >
                                    Jenis Muatan *
                                </label>
                                <select
                                    id="shipment-cargo-type"
                                    value={data.cargo_type}
                                    onChange={(e) =>
                                        setData(
                                            'cargo_type',
                                            e.target.value as any,
                                        )
                                    }
                                    className="w-full rounded-xl border border-input bg-background p-2.5 text-xs font-medium focus:border-primary focus:outline-none"
                                >
                                    <option value="general">
                                        Umum (General Cargo)
                                    </option>
                                    <option value="fragile">
                                        Mudah Pecah (Fragile)
                                    </option>
                                    <option value="liquid">
                                        Cair (Liquid)
                                    </option>
                                    <option value="perishable">
                                        Mudah Rusak / Basi (Perishable)
                                    </option>
                                    <option value="other">Lainnya</option>
                                </select>
                            </div>

                            {data.cargo_type === 'other' && (
                                <div className="space-y-1">
                                    <label
                                        htmlFor="shipment-cargo-type-details"
                                        className="text-xs font-semibold text-muted-foreground"
                                    >
                                        Rincian Muatan Lainnya *
                                    </label>
                                    <input
                                        id="shipment-cargo-type-details"
                                        type="text"
                                        value={data.cargo_type_details}
                                        onChange={(e) =>
                                            setData(
                                                'cargo_type_details',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-input bg-background p-2.5 text-xs"
                                        required
                                    />
                                </div>
                            )}

                            {/* Weight & Volume */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label
                                        htmlFor="shipment-total-weight-kg"
                                        className="text-xs font-semibold text-muted-foreground"
                                    >
                                        Berat Total (kg) *
                                    </label>
                                    <input
                                        id="shipment-total-weight-kg"
                                        type="number"
                                        step="0.001"
                                        value={data.total_weight_kg}
                                        onChange={(e) =>
                                            setData(
                                                'total_weight_kg',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-input bg-background p-2.5 text-xs font-bold"
                                        min="0.001"
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold text-muted-foreground">
                                        Volume (m³)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.001"
                                        value={data.volume_m3}
                                        onChange={(e) =>
                                            setData('volume_m3', e.target.value)
                                        }
                                        className="w-full rounded-xl border border-input bg-background p-2.5 text-xs"
                                        min="0"
                                    />
                                </div>
                            </div>

                            {/* Packaging Type */}
                            <div className="space-y-1">
                                <label
                                    htmlFor="shipment-packaging-type"
                                    className="text-xs font-semibold text-muted-foreground"
                                >
                                    Jenis Kemasan *
                                </label>
                                <select
                                    id="shipment-packaging-type"
                                    value={data.packaging_type}
                                    onChange={(e) =>
                                        setData(
                                            'packaging_type',
                                            e.target.value as any,
                                        )
                                    }
                                    className="w-full rounded-xl border border-input bg-background p-2.5 text-xs font-medium focus:border-primary focus:outline-none"
                                >
                                    <option value="box">Dus / Karton</option>
                                    <option value="pallet">
                                        Palet Kayu / Plastik
                                    </option>
                                    <option value="crate">
                                        Peti Kayu (Crate)
                                    </option>
                                    <option value="container">Kontainer</option>
                                    <option value="other">Lainnya</option>
                                </select>
                            </div>

                            {/* Handling Instructions */}
                            <div className="space-y-1">
                                <label
                                    htmlFor="shipment-handling-instructions"
                                    className="text-xs font-semibold text-muted-foreground"
                                >
                                    Cara Penanganan *
                                </label>
                                <textarea
                                    id="shipment-handling-instructions"
                                    value={data.handling_instructions}
                                    onChange={(e) =>
                                        setData(
                                            'handling_instructions',
                                            e.target.value,
                                        )
                                    }
                                    rows={2}
                                    className="w-full rounded-xl border border-input bg-background p-2.5 text-xs"
                                    placeholder="Misal: Jangan ditindih barang berat, gunakan forklift, simpan di tempat kering"
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label
                                    htmlFor="shipment-special-notes"
                                    className="text-xs font-semibold text-muted-foreground"
                                >
                                    Catatan Khusus
                                </label>
                                <input
                                    id="shipment-special-notes"
                                    type="text"
                                    value={data.special_notes}
                                    onChange={(e) =>
                                        setData('special_notes', e.target.value)
                                    }
                                    className="w-full rounded-xl border border-input bg-background p-2.5 text-xs"
                                    placeholder="Catatan tambahan bagi tim operasional"
                                />
                            </div>
                        </div>
                    )}

                    {/* STEP 4: Jadwal & Ekspedisi */}
                    {currentStep === 4 && (
                        <div className="space-y-4 rounded-2xl bg-card p-4 shadow-sm">
                            <h2 className="text-sm font-bold text-foreground">
                                4. Jadwal & Ekspedisi
                            </h2>

                            {/* Shipping & Arrival Date */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label
                                        htmlFor="shipment-shipping-date"
                                        className="text-xs font-semibold text-muted-foreground"
                                    >
                                        Tanggal Kirim *
                                    </label>
                                    <input
                                        id="shipment-shipping-date"
                                        type="date"
                                        value={data.shipping_date}
                                        onChange={(e) =>
                                            setData(
                                                'shipping_date',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-input bg-background p-2.5 text-xs font-medium"
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label
                                        htmlFor="shipment-estimated-arrival-date"
                                        className="text-xs font-semibold text-muted-foreground"
                                    >
                                        Estimasi Tiba *
                                    </label>
                                    <input
                                        id="shipment-estimated-arrival-date"
                                        type="date"
                                        value={data.estimated_arrival_date}
                                        onChange={(e) =>
                                            setData(
                                                'estimated_arrival_date',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-input bg-background p-2.5 text-xs font-medium"
                                        min={data.shipping_date}
                                        required
                                    />
                                </div>
                            </div>

                            {/* Carrier & Tracking */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <label
                                        htmlFor="shipment-carrier-service"
                                        className="text-xs font-semibold text-muted-foreground"
                                    >
                                        Jasa Pengangkut / Ekspedisi
                                    </label>
                                    <input
                                        id="shipment-carrier-service"
                                        type="text"
                                        value={data.carrier_service}
                                        onChange={(e) =>
                                            setData(
                                                'carrier_service',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-input bg-background p-2.5 text-xs"
                                        placeholder="Misal: Armada Internal / JNE Trucking / Samudera Logistics"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label
                                        htmlFor="shipment-tracking-number"
                                        className="text-xs font-semibold text-muted-foreground"
                                    >
                                        Nomor Resi / Referensi
                                    </label>
                                    <input
                                        id="shipment-tracking-number"
                                        type="text"
                                        value={data.tracking_number}
                                        onChange={(e) =>
                                            setData(
                                                'tracking_number',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-input bg-background p-2.5 font-mono text-xs uppercase"
                                        placeholder="Nomor resi dari pengangkut"
                                    />
                                </div>
                            </div>

                            {/* Driver Name & Estimated Cost */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <label
                                        htmlFor="shipment-driver-name"
                                        className="text-xs font-semibold text-muted-foreground"
                                    >
                                        Nama Pengemudi / Operator
                                    </label>
                                    <input
                                        id="shipment-driver-name"
                                        type="text"
                                        value={data.driver_name}
                                        onChange={(e) =>
                                            setData(
                                                'driver_name',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-input bg-background p-2.5 text-xs"
                                        placeholder="Nama pengemudi truk / kapten armada"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label
                                        htmlFor="shipment-estimated-cost"
                                        className="text-xs font-semibold text-muted-foreground"
                                    >
                                        Estimasi Biaya Pengiriman (Rp) *
                                    </label>
                                    <RupiahInput
                                        id="shipment-estimated-cost"
                                        label="Estimasi biaya pengiriman"
                                        value={data.estimated_cost}
                                        onChange={(value) =>
                                            setData('estimated_cost', value)
                                        }
                                        invalid={Boolean(errors.estimated_cost)}
                                        required
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 5: Konfirmasi / Ringkasan */}
                    {currentStep === 5 && (
                        <div className="space-y-4 rounded-2xl bg-card p-4 shadow-sm">
                            <div className="flex items-center gap-2 text-primary">
                                <CheckCircle2 className="h-5 w-5" />
                                <h2 className="text-sm font-bold text-foreground">
                                    5. Ringkasan Pengiriman
                                </h2>
                            </div>

                            {/* Recap Cards */}
                            <div className="space-y-2.5 text-xs">
                                <div className="space-y-1 rounded-xl bg-muted/40 p-3">
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                                        Rute & Moda
                                    </span>
                                    <p className="text-sm font-bold text-foreground">
                                        {data.origin} → {data.destination}
                                    </p>
                                    <p className="text-muted-foreground">
                                        Jenis:{' '}
                                        {data.shipment_type.toUpperCase()} ·
                                        Moda:{' '}
                                        {data.transport_mode.toUpperCase()} (
                                        {data.fleet_type})
                                    </p>
                                </div>

                                <div className="space-y-1 rounded-xl bg-muted/40 p-3">
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                                        Barang Muatan ({data.items.length} item)
                                    </span>
                                    <div className="divide-y divide-border/40">
                                        {data.items.map((it, i) => (
                                            <div
                                                key={i}
                                                className="flex justify-between py-1"
                                            >
                                                <span>{it.display_name}</span>
                                                <strong className="text-foreground">
                                                    {it.quantity} {it.unit}
                                                </strong>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/40 p-3">
                                    <div>
                                        <span className="block text-[10px] text-muted-foreground">
                                            Jadwal Kirim
                                        </span>
                                        <strong className="text-foreground">
                                            {data.shipping_date}
                                        </strong>
                                    </div>
                                    <div>
                                        <span className="block text-[10px] text-muted-foreground">
                                            Estimasi Tiba
                                        </span>
                                        <strong className="text-foreground">
                                            {data.estimated_arrival_date}
                                        </strong>
                                    </div>
                                    <div>
                                        <span className="block text-[10px] text-muted-foreground">
                                            Berat Total
                                        </span>
                                        <strong className="text-foreground">
                                            {data.total_weight_kg} kg
                                        </strong>
                                    </div>
                                    <div>
                                        <span className="block text-[10px] text-muted-foreground">
                                            Estimasi Biaya
                                        </span>
                                        <strong className="text-foreground">
                                            {formatRp(data.estimated_cost)}
                                        </strong>
                                    </div>
                                </div>
                            </div>

                            {/* Submission Error */}
                            <button
                                type="submit"
                                disabled={processing || data.items.length === 0}
                                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-bold text-primary-foreground shadow-md transition-all disabled:opacity-50"
                            >
                                {processing && (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                )}
                                <span>Simpan & Jadwalkan Pengiriman</span>
                            </button>
                        </div>
                    )}

                    {stepError && (
                        <p
                            role="alert"
                            className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
                        >
                            {stepError}
                        </p>
                    )}
                    {/* Step Navigation Buttons */}
                    <div className="flex items-center justify-between pt-2">
                        {currentStep > 1 ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setStepError('');
                                    setCurrentStep((step) => step - 1);
                                }}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border bg-card px-4 text-sm font-semibold text-muted-foreground hover:bg-muted"
                            >
                                <ChevronLeft className="h-4 w-4" />
                                <span>Sebelumnya</span>
                            </button>
                        ) : (
                            <div />
                        )}

                        {currentStep < 5 && (
                            <button
                                type="button"
                                onClick={(event) => {
                                    if (
                                        !event.currentTarget.form?.reportValidity()
                                    )
                                        return;
                                    if (
                                        currentStep === 2 &&
                                        data.items.length === 0
                                    ) {
                                        setStepError(
                                            'Pilih minimal satu barang untuk pengiriman ini.',
                                        );
                                        return;
                                    }
                                    setStepError('');
                                    setCurrentStep((s) => s + 1);
                                }}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                <span>Lanjutkan</span>
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </PracticeLayout>
    );
}
