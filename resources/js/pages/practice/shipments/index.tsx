import { Link, router } from '@inertiajs/react';
import {
    ArrowRight,
    Calendar,
    ChevronRight,
    Package,
    Plus,
    Printer,
    ScanLine,
    Search,
    Truck,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import PracticeLayout from '@/layouts/practice/practice-layout';
import { formatDate, formatRp } from '@/lib/format';
import practice from '@/routes/practice';
import type { Paginated, Shipment } from '@/types';

const BarcodeScannerModal = lazy(
    () => import('@/components/practice/barcode-scanner-modal'),
);

type Filters = {
    search?: string;
    shipment_type?: string;
    transport_mode?: string;
    status?: string;
    shipping_date?: string;
};

type Props = {
    shipments: Paginated<Shipment>;
    filters: Filters;
    receiptOnly: boolean;
};

const statuses: Record<
    Shipment['status'],
    { label: string; className: string }
> = {
    scheduled: {
        label: 'Dijadwalkan',
        className: 'bg-amber-100 text-amber-900',
    },
    shipped: { label: 'Dikirim', className: 'bg-blue-100 text-blue-900' },
    in_transit: {
        label: 'Dalam perjalanan',
        className: 'bg-indigo-100 text-indigo-900',
    },
    received: {
        label: 'Diterima',
        className: 'bg-emerald-100 text-emerald-900',
    },
    cancelled: { label: 'Dibatalkan', className: 'bg-rose-100 text-rose-900' },
};

const typeLabels = { domestic: 'Domestik', export: 'Ekspor', import: 'Impor' };
const modeLabels = { land: 'Darat', sea: 'Laut', air: 'Udara' };
const filterClass =
    'min-h-11 w-full min-w-0 rounded-lg border bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary';

export default function ShipmentIndex({
    shipments,
    filters,
    receiptOnly,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [scannerOpen, setScannerOpen] = useState(false);
    const [tracking, setTracking] = useState(false);
    const [trackingError, setTrackingError] = useState('');
    const trackingRequest = useRef<AbortController | null>(null);
    useEffect(() => () => trackingRequest.current?.abort(), []);
    const title = receiptOnly ? 'Cetak Resi' : 'Pengiriman';
    const listUrl = receiptOnly
        ? practice.shipments.receipts.url()
        : practice.shipments.index.url();
    const hasFilters = Object.values(filters).some(Boolean);

    function applyFilter(key: keyof Filters, value: string) {
        router.get(
            listUrl,
            { ...filters, search, [key]: value || undefined },
            { preserveState: true, preserveScroll: true },
        );
    }

    async function trackShipment(code: string) {
        if (trackingRequest.current) return;
        const request = new AbortController();
        trackingRequest.current = request;
        setTracking(true);
        setTrackingError('');

        try {
            const response = await fetch(
                practice.shipments.track.url({ query: { code } }),
                {
                    headers: { Accept: 'application/json' },
                    signal: request.signal,
                    cache: 'no-store',
                },
            );
            if (response.status === 404 || response.status === 422) {
                setTrackingError(
                    'Pengiriman tidak ditemukan. Pindai barcode nomor pengiriman KRM pada resi AS LogiEdu.',
                );
                return;
            }
            if (!response.ok) throw new Error('Shipment lookup failed');
            const { shipment_id: shipmentId }: { shipment_id: number } =
                await response.json();
            if (!request.signal.aborted)
                router.visit(practice.shipments.show.url(shipmentId));
        } catch {
            if (!request.signal.aborted)
                setTrackingError(
                    'Pengiriman gagal dibuka. Periksa koneksi dan coba lagi.',
                );
        } finally {
            trackingRequest.current = null;
            if (!request.signal.aborted) setTracking(false);
        }
    }

    return (
        <PracticeLayout title={title}>
            <div className="space-y-5">
                <header className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">
                            {title}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {receiptOnly
                                ? 'Pilih pengiriman untuk membuka dan mencetak resinya.'
                                : 'Jadwalkan pengiriman dan pantau statusnya.'}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            disabled={tracking || scannerOpen}
                            onClick={() => {
                                setTrackingError('');
                                setScannerOpen(true);
                            }}
                        >
                            <ScanLine aria-hidden="true" /> Pindai Resi
                        </Button>
                        {!receiptOnly && (
                            <Button asChild className="min-h-11">
                                <Link href={practice.shipments.create.url()}>
                                    <Plus aria-hidden="true" /> Jadwalkan
                                    Pengiriman
                                </Link>
                            </Button>
                        )}
                    </div>
                </header>

                {tracking && (
                    <p role="status" className="text-sm text-muted-foreground">
                        Mencari pengiriman…
                    </p>
                )}
                {trackingError && (
                    <p
                        role="alert"
                        className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                    >
                        {trackingError}
                    </p>
                )}
                {scannerOpen && (
                    <Suspense
                        fallback={
                            <p
                                role="status"
                                className="text-sm text-muted-foreground"
                            >
                                Membuka pemindai…
                            </p>
                        }
                    >
                        <BarcodeScannerModal
                            open
                            onClose={() => setScannerOpen(false)}
                            onCodeDetected={(code) => void trackShipment(code)}
                            title="Pindai Resi AS LogiEdu"
                            codeLabel="Nomor pengiriman (KRM)"
                        />
                    </Suspense>
                )}

                <div className="space-y-3 rounded-xl border bg-card p-3 sm:p-4">
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            applyFilter('search', search.trim());
                        }}
                        className="flex gap-2"
                    >
                        <div className="relative min-w-0 flex-1">
                            <Search
                                className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                aria-label="Cari pengiriman"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Nomor, asal, atau tujuan"
                                className={`${filterClass} pl-9`}
                            />
                        </div>
                        <Button
                            type="submit"
                            variant="secondary"
                            className="min-h-11"
                        >
                            Cari
                        </Button>
                    </form>
                    <div className="grid gap-2 min-[380px]:grid-cols-2 md:grid-cols-4">
                        <select
                            aria-label="Jenis pengiriman"
                            value={filters.shipment_type ?? ''}
                            onChange={(event) =>
                                applyFilter('shipment_type', event.target.value)
                            }
                            className={filterClass}
                        >
                            <option value="">Semua jenis</option>
                            {Object.entries(typeLabels).map(
                                ([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ),
                            )}
                        </select>
                        <select
                            aria-label="Status pengiriman"
                            value={filters.status ?? ''}
                            onChange={(event) =>
                                applyFilter('status', event.target.value)
                            }
                            className={filterClass}
                        >
                            <option value="">Semua status</option>
                            {Object.entries(statuses).map(([value, status]) => (
                                <option key={value} value={value}>
                                    {status.label}
                                </option>
                            ))}
                        </select>
                        <select
                            aria-label="Moda transportasi"
                            value={filters.transport_mode ?? ''}
                            onChange={(event) =>
                                applyFilter(
                                    'transport_mode',
                                    event.target.value,
                                )
                            }
                            className={filterClass}
                        >
                            <option value="">Semua moda</option>
                            {Object.entries(modeLabels).map(
                                ([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ),
                            )}
                        </select>
                        <input
                            type="date"
                            aria-label="Tanggal kirim"
                            value={filters.shipping_date ?? ''}
                            onChange={(event) =>
                                applyFilter('shipping_date', event.target.value)
                            }
                            className={filterClass}
                        />
                    </div>
                    {hasFilters && (
                        <Button
                            variant="ghost"
                            onClick={() => {
                                setSearch('');
                                router.get(
                                    listUrl,
                                    {},
                                    {
                                        preserveState: true,
                                        preserveScroll: true,
                                    },
                                );
                            }}
                        >
                            Reset filter
                        </Button>
                    )}
                </div>

                {shipments.data.length === 0 ? (
                    <div className="grid justify-items-center gap-2 rounded-xl border border-dashed bg-card px-4 py-10 text-center">
                        <Truck
                            className="size-8 text-primary"
                            aria-hidden="true"
                        />
                        <h2 className="text-base font-semibold">
                            {hasFilters
                                ? 'Pengiriman tidak ditemukan'
                                : 'Belum ada pengiriman'}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {hasFilters
                                ? 'Coba kata kunci lain atau reset filter.'
                                : receiptOnly
                                  ? 'Resi tersedia setelah pengiriman dijadwalkan.'
                                  : 'Gunakan tombol Jadwalkan Pengiriman untuk memulai.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                        {shipments.data.map((shipment) => {
                            const status = statuses[shipment.status] ?? {
                                label: shipment.status,
                                className: 'bg-muted text-muted-foreground',
                            };
                            const href = receiptOnly
                                ? practice.shipments.print.url(shipment.id)
                                : practice.shipments.show.url(shipment.id);
                            const itemQuantity =
                                shipment.items?.reduce(
                                    (sum, item) => sum + item.quantity,
                                    0,
                                ) ?? 0;

                            return (
                                <article
                                    key={shipment.id}
                                    className="flex min-w-0 flex-col rounded-xl border bg-card"
                                >
                                    <div className="flex flex-1 flex-col gap-3 p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-sm font-semibold tracking-tight">
                                                {shipment.shipment_number}
                                            </span>
                                            <span
                                                className={`rounded-md px-2 py-1 text-xs font-semibold ${status.className}`}
                                            >
                                                {status.label}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 border-y py-3 text-sm">
                                            <div>
                                                <p className="text-xs text-muted-foreground">
                                                    Asal
                                                </p>
                                                <p className="mt-0.5 font-medium wrap-anywhere">
                                                    {shipment.origin}
                                                </p>
                                            </div>
                                            <ArrowRight
                                                className="mt-4 size-4 text-primary"
                                                aria-hidden="true"
                                            />
                                            <div>
                                                <p className="text-xs text-muted-foreground">
                                                    Tujuan
                                                </p>
                                                <p className="mt-0.5 font-medium wrap-anywhere">
                                                    {shipment.destination}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Calendar
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                {formatDate(
                                                    shipment.shipping_date,
                                                )}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5">
                                                <Truck
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                {
                                                    modeLabels[
                                                        shipment.transport_mode
                                                    ]
                                                }{' '}
                                                ·{' '}
                                                {
                                                    typeLabels[
                                                        shipment.shipment_type
                                                    ]
                                                }
                                            </span>
                                            {!receiptOnly && (
                                                <>
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <Package
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                        {itemQuantity} unit (
                                                        {Number(
                                                            shipment.total_weight_kg,
                                                        )}{' '}
                                                        kg)
                                                    </span>
                                                    <span>
                                                        {shipment.fleet_type}
                                                    </span>
                                                    <span className="tabular-nums">
                                                        {formatRp(
                                                            shipment.estimated_cost,
                                                        )}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        {shipment.tracking_number && (
                                            <p className="text-xs wrap-anywhere text-muted-foreground">
                                                Resi pengangkut{' '}
                                                <span className="font-semibold text-foreground">
                                                    {shipment.tracking_number}
                                                </span>
                                            </p>
                                        )}
                                    </div>
                                    <Link
                                        href={href}
                                        className="flex min-h-11 items-center justify-between gap-2 rounded-b-xl border-t px-4 text-sm font-semibold text-primary hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-primary"
                                    >
                                        {receiptOnly
                                            ? 'Buka Resi'
                                            : 'Lihat Detail'}
                                        {receiptOnly ? (
                                            <Printer
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <ChevronRight
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </Link>
                                </article>
                            );
                        })}
                    </div>
                )}

                {shipments.last_page > 1 && (
                    <nav
                        aria-label="Halaman pengiriman"
                        className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"
                    >
                        <p className="text-sm text-muted-foreground">
                            Halaman {shipments.current_page} dari{' '}
                            {shipments.last_page}
                        </p>
                        <div className="flex gap-2">
                            {shipments.prev_page_url && (
                                <Button asChild variant="outline">
                                    <Link href={shipments.prev_page_url}>
                                        Sebelumnya
                                    </Link>
                                </Button>
                            )}
                            {shipments.next_page_url && (
                                <Button asChild variant="outline">
                                    <Link href={shipments.next_page_url}>
                                        Selanjutnya
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </nav>
                )}
            </div>
        </PracticeLayout>
    );
}
