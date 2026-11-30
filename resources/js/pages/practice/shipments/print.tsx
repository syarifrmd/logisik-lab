import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import practice from '@/routes/practice';
import type { Shipment } from '@/types';

export default function ShipmentPrint({ shipment }: { shipment: Shipment }) {
    return (
        <main className="min-h-dvh bg-muted/40 px-4 py-6 print:min-h-0 print:bg-white print:p-0">
            <Head title={`Cetak Resi ${shipment.shipment_number}`} />
            <style>{`
                @page { size: A4; margin: 14mm; }
                @media print { html, html.dark, body { background: white; color-scheme: light; } }
            `}</style>

            <div className="mx-auto mb-4 flex max-w-2xl flex-wrap items-center justify-between gap-2 print:hidden">
                <Button asChild variant="ghost">
                    <Link href={practice.shipments.receipts.url()}>
                        <ArrowLeft aria-hidden="true" /> Kembali ke daftar resi
                    </Link>
                </Button>
                <Button onClick={() => window.print()}>
                    <Printer aria-hidden="true" /> Cetak Resi
                </Button>
            </div>

            <article className="mx-auto max-w-2xl rounded-xl border bg-white p-5 text-slate-950 sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0">
                <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                    <div>
                        <p className="text-sm font-semibold">AS LogiEdu</p>
                        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                            Resi Pengiriman
                        </h1>
                    </div>
                    <div>
                        <p className="text-sm text-slate-600">
                            Nomor pengiriman
                        </p>
                        <p className="font-semibold break-all">
                            {shipment.shipment_number}
                        </p>
                        {shipment.status === 'cancelled' && (
                            <p className="mt-1 text-sm font-semibold">
                                Dibatalkan
                            </p>
                        )}
                    </div>
                </header>

                <dl className="grid grid-cols-2 gap-4 border-b border-slate-200 py-5 text-sm">
                    <div>
                        <dt className="text-slate-600">Asal</dt>
                        <dd className="mt-1 font-semibold wrap-anywhere">
                            {shipment.origin}, {shipment.origin_country}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-slate-600">Tujuan</dt>
                        <dd className="mt-1 font-semibold wrap-anywhere">
                            {shipment.destination},{' '}
                            {shipment.destination_country}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-slate-600">Tanggal kirim</dt>
                        <dd className="mt-1 font-semibold">
                            {formatDate(shipment.shipping_date)}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-slate-600">Estimasi tiba</dt>
                        <dd className="mt-1 font-semibold">
                            {formatDate(shipment.estimated_arrival_date)}
                        </dd>
                    </div>
                    {shipment.carrier_service && (
                        <div>
                            <dt className="text-slate-600">Pengangkut</dt>
                            <dd className="mt-1 font-semibold wrap-anywhere">
                                {shipment.carrier_service}
                            </dd>
                        </div>
                    )}
                    {shipment.tracking_number && (
                        <div>
                            <dt className="text-slate-600">
                                Nomor resi pengangkut
                            </dt>
                            <dd className="mt-1 font-semibold break-all">
                                {shipment.tracking_number}
                            </dd>
                        </div>
                    )}
                </dl>

                <section className="mt-5">
                    <h2 className="mb-2 text-base font-semibold">
                        Daftar muatan
                    </h2>
                    <table className="w-full table-fixed text-left text-sm">
                        <thead className="border-y border-slate-300">
                            <tr>
                                <th scope="col" className="py-2 pr-2">
                                    Barang
                                </th>
                                <th
                                    scope="col"
                                    className="w-24 py-2 text-right"
                                >
                                    Jumlah
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {shipment.items?.map((item) => (
                                <tr
                                    key={item.id}
                                    className="break-inside-avoid"
                                >
                                    <td className="py-2 pr-2 wrap-anywhere">
                                        <span className="block font-medium">
                                            {item.product_name_snapshot}
                                        </span>
                                        <span className="text-slate-600">
                                            {item.product_code_snapshot}
                                        </span>
                                    </td>
                                    <td className="py-2 text-right wrap-anywhere">
                                        {item.quantity}{' '}
                                        {item.base_unit_snapshot}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
                <p className="mt-6 border-t border-slate-300 pt-3 text-xs text-slate-600">
                    Dokumen praktik AS LogiEdu
                </p>
            </article>
        </main>
    );
}
