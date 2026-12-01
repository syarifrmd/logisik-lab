import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Pencil, Printer } from 'lucide-react';
import { useRef, useState } from 'react';
import { ShipmentContactsFields } from '@/components/practice/shipment-contacts-fields';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import practice from '@/routes/practice';
import type { Shipment, ShipmentContacts } from '@/types';

const shipmentTypes = {
    domestic: 'Domestik',
    export: 'Ekspor',
    import: 'Impor',
};
const transportModes = { land: 'Darat', sea: 'Laut', air: 'Udara' };
const packagingTypes = {
    box: 'Karton',
    pallet: 'Palet',
    crate: 'Peti',
    container: 'Kontainer',
    other: 'Lainnya',
};
const numberFormat = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 3,
});

export default function ShipmentPrint({
    shipment,
    barcodeSvg,
}: {
    shipment: Shipment & ShipmentContacts;
    barcodeSvg: string;
}) {
    const [editing, setEditing] = useState(false);
    const editButton = useRef<HTMLButtonElement>(null);
    const contacts = useForm<ShipmentContacts>({
        sender_name: shipment.sender_name,
        sender_address: shipment.sender_address,
        sender_phone: shipment.sender_phone,
        recipient_name: shipment.recipient_name,
        recipient_address: shipment.recipient_address,
        recipient_phone: shipment.recipient_phone,
    });
    const parties = [
        {
            title: 'Penerima',
            name: shipment.recipient_name,
            phone: shipment.recipient_phone,
            address: shipment.recipient_address,
            region: shipment.destination,
            regionLabel: 'Tujuan',
            country: shipment.destination_country,
        },
        {
            title: 'Pengirim',
            name: shipment.sender_name,
            phone: shipment.sender_phone,
            address: shipment.sender_address,
            region: shipment.origin,
            regionLabel: 'Asal',
            country: shipment.origin_country,
        },
    ];
    const needsContacts = parties.some(
        ({ name, address }) => !name || !address,
    );

    return (
        <main className="min-h-dvh bg-muted/40 px-4 py-6 print:min-h-0 print:bg-white print:p-0">
            <Head title={`Cetak Resi ${shipment.shipment_number}`} />
            <style>{`
                @page { size: A4; margin: 12mm; }
                @media print { html, html.dark, body { background: white; color-scheme: light; } }
            `}</style>

            <div className="mx-auto mb-4 max-w-2xl space-y-4 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button asChild variant="ghost" className="min-h-11">
                        <Link href={practice.shipments.receipts.url()}>
                            <ArrowLeft aria-hidden="true" /> Daftar resi
                        </Link>
                    </Button>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            aria-expanded={editing}
                            ref={editButton}
                            onClick={() => setEditing(!editing)}
                        >
                            <Pencil aria-hidden="true" />{' '}
                            {needsContacts
                                ? 'Lengkapi data resi'
                                : 'Ubah data resi'}
                        </Button>
                        <Button
                            type="button"
                            className="min-h-11"
                            onClick={() => window.print()}
                            disabled={editing || contacts.processing}
                        >
                            <Printer aria-hidden="true" /> Cetak Resi
                        </Button>
                    </div>
                </div>
                {editing && (
                    <form
                        className="space-y-4 rounded-xl border bg-card p-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            contacts.patch(
                                practice.shipments.updateReceipt.url(
                                    shipment.id,
                                ),
                                {
                                    preserveScroll: true,
                                onSuccess: () => {
                                    setEditing(false);
                                    editButton.current?.focus();
                                },
                                },
                            );
                        }}
                    >
                        <h2 className="text-lg font-semibold">
                            Data pengirim dan penerima
                        </h2>
                        <ShipmentContactsFields
                            contacts={contacts.data}
                            onChange={(field, value) =>
                                contacts.setData(field, value)
                            }
                            errors={contacts.errors}
                        />
                        <Button type="submit" disabled={contacts.processing}>
                            Simpan data resi
                        </Button>
                    </form>
                )}
            </div>

            <article className="mx-auto max-w-2xl border-2 border-slate-900 bg-white text-slate-950 print:max-w-[150mm]">
                <div className="break-inside-avoid">
                    <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-900 px-4 py-3 sm:px-6">
                        <div>
                            <p className="text-xs font-semibold text-slate-600">
                                AS LogiEdu
                            </p>
                            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                                Resi Pengiriman
                            </h1>
                        </div>
                        <p className="text-right text-sm font-semibold">
                            {shipmentTypes[shipment.shipment_type]} ·{' '}
                            {transportModes[shipment.transport_mode]}
                            {shipment.status === 'cancelled' && (
                                <span className="block">Dibatalkan</span>
                            )}
                        </p>
                    </header>
                    <div className="border-b border-dashed border-slate-700 px-4 py-3 text-center sm:px-6">
                        <p className="text-xs font-medium text-slate-600">
                            Nomor pengiriman
                        </p>
                        <img
                            className="mx-auto my-2 block h-16 w-full max-w-md sm:h-20 print:h-16"
                            alt={`Barcode Code 128 untuk ${shipment.shipment_number}`}
                            src={`data:image/svg+xml,${encodeURIComponent(barcodeSvg)}`}
                        />
                        <p className="text-base font-bold tracking-wide break-all tabular-nums">
                            {shipment.shipment_number}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 border-b border-slate-900 sm:grid-cols-2 print:grid-cols-2">
                    {parties.map(
                        ({
                            title,
                            name,
                            phone,
                            address,
                            region,
                            regionLabel,
                            country,
                        }) => (
                            <section
                                key={title}
                                className="min-w-0 break-inside-avoid px-4 py-3 first:border-b first:border-slate-400 sm:px-6 sm:first:border-r sm:first:border-b-0 print:first:border-r print:first:border-b-0"
                            >
                                <h2 className="text-xs font-semibold text-slate-600">
                                    {title}
                                </h2>
                                <p className="mt-1 font-bold wrap-anywhere">
                                    {name ?? 'Nama belum diisi'}
                                </p>
                                {phone && (
                                    <p className="mt-0.5 text-xs wrap-anywhere tabular-nums">
                                        {phone}
                                    </p>
                                )}
                                <p className="mt-2 text-sm leading-snug wrap-anywhere whitespace-pre-line">
                                    {address ?? 'Alamat lengkap belum diisi'}
                                </p>
                                <p className="mt-1 text-xs wrap-anywhere text-slate-600">
                                    {regionLabel}: {region}, {country}
                                </p>
                            </section>
                        ),
                    )}
                </div>

                <dl className="grid break-inside-avoid grid-cols-2 gap-x-4 gap-y-3 border-b-2 border-slate-900 px-4 py-3 text-sm sm:grid-cols-3 sm:px-6 print:grid-cols-3">
                    <Detail
                        label="Berat total"
                        value={`${numberFormat.format(Number(shipment.total_weight_kg))} kg`}
                    />
                    {shipment.volume_m3 && (
                        <Detail
                            label="Volume"
                            value={`${numberFormat.format(Number(shipment.volume_m3))} m³`}
                        />
                    )}
                    <Detail
                        label="Kemasan"
                        value={
                            shipment.packaging_type_details ||
                            packagingTypes[shipment.packaging_type]
                        }
                    />
                    <Detail
                        label="Tanggal kirim"
                        value={formatDate(shipment.shipping_date)}
                    />
                    <Detail
                        label="Estimasi tiba"
                        value={formatDate(shipment.estimated_arrival_date)}
                    />
                    {shipment.carrier_service && (
                        <Detail
                            label="Pengangkut"
                            value={shipment.carrier_service}
                        />
                    )}
                    {shipment.tracking_number && (
                        <Detail
                            label="Resi pengangkut"
                            value={shipment.tracking_number}
                        />
                    )}
                </dl>

                <section
                    aria-labelledby="receipt-cargo"
                    className="px-4 py-3 sm:px-6"
                >
                    <h2 id="receipt-cargo" className="mb-2 text-sm font-bold">
                        Daftar muatan
                    </h2>
                    <table className="w-full table-fixed text-left text-xs">
                        <thead className="border-y border-slate-400">
                            <tr>
                                <th scope="col" className="py-2">
                                    Barang / kode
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
                                        <span className="block font-semibold">
                                            {item.product_name_snapshot}
                                        </span>
                                        <span className="text-slate-600">
                                            {item.product_code_snapshot}
                                        </span>
                                    </td>
                                    <td className="py-2 text-right wrap-anywhere tabular-nums">
                                        {item.quantity}{' '}
                                        {item.base_unit_snapshot}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
                <p className="border-t border-slate-400 px-4 py-2 text-xs text-slate-600 sm:px-6">
                    Dokumen praktik AS LogiEdu
                </p>
            </article>
        </main>
    );
}

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0">
            <dt className="text-xs text-slate-600">{label}</dt>
            <dd className="font-semibold wrap-anywhere tabular-nums">
                {value}
            </dd>
        </div>
    );
}
