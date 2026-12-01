import { Link, usePage } from '@inertiajs/react';
import StudentClassroomCard from '@/components/student-classroom-card';
import type { Classroom } from '@/types/classroom';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    ChevronRight,
    ClipboardList,
    Package,
    Truck,
} from 'lucide-react';
import PracticeLayout from '@/layouts/practice/practice-layout';
import practice from '@/routes/practice';
import { index as tasks } from '@/routes/practice/tasks';

type Stats = {
    product_count: number;
    total_inbound: number;
    total_outbound: number;
    total_stock_good: number;
    total_stock_damaged: number;
    total_stock_physical: number;
};

type Props = {
    stats: Stats;
    classrooms: Classroom[];
};

export default function PracticeHome({ stats, classrooms }: Props) {
    const { auth } = usePage().props;
    const stockSummary = [
        {
            label: 'Jenis barang',
            value: stats.product_count,
            sublabel: 'SKU aktif',
        },
        {
            label: 'Barang masuk',
            value: stats.total_inbound,
            sublabel: 'unit tercatat',
        },
        {
            label: 'Barang keluar',
            value: stats.total_outbound,
            sublabel: 'unit tercatat',
        },
    ];

    const quickActions = [
        { label: 'Tugas saya', href: tasks.url(), icon: ClipboardList },
        {
            label: 'Data Barang',
            href: practice.products.index.url(),
            icon: Package,
        },
        {
            label: 'Barang Masuk',
            href: practice.inbound.index.url(),
            icon: ArrowDownToLine,
        },
        {
            label: 'Barang Keluar',
            href: practice.outbound.index.url(),
            icon: ArrowUpFromLine,
        },
        {
            label: 'Pengiriman',
            href: practice.shipments.index.url(),
            icon: Truck,
        },
    ];

    return (
        <PracticeLayout title="Beranda">
            <div className="space-y-6 sm:space-y-8">
                <header className="border-b pb-5">
                    <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                        Ruang praktik
                    </h1>
                    <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
                        {auth.user.name}
                    </p>
                </header>

                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,0.55fr)]">
                    <section className="min-w-0 space-y-4">
                        <h2 className="text-lg font-semibold">
                            Ringkasan stok
                        </h2>
                        <div className="overflow-hidden rounded-lg border bg-card">
                            <dl className="border-l-4 border-l-primary px-4 py-5 sm:px-6">
                                <dt className="text-sm font-medium">
                                    Stok fisik
                                </dt>
                                <dd className="mt-1 text-4xl leading-tight font-semibold tracking-tight wrap-anywhere tabular-nums">
                                    {stats.total_stock_physical.toLocaleString(
                                        'id-ID',
                                    )}
                                    <span className="ml-2 text-sm font-normal tracking-normal text-muted-foreground">
                                        unit
                                    </span>
                                </dd>
                            </dl>
                            <dl className="grid grid-cols-2 gap-px border-y bg-border">
                                <div className="min-w-0 bg-card px-4 py-3 sm:px-6">
                                    <dt className="text-sm text-muted-foreground">
                                        Kondisi baik
                                    </dt>
                                    <dd className="font-semibold wrap-anywhere tabular-nums">
                                        {stats.total_stock_good.toLocaleString(
                                            'id-ID',
                                        )}
                                    </dd>
                                </div>
                                <div className="min-w-0 bg-card px-4 py-3 sm:px-6">
                                    <dt className="text-sm text-muted-foreground">
                                        Kondisi rusak
                                    </dt>
                                    <dd className="font-semibold wrap-anywhere tabular-nums">
                                        {stats.total_stock_damaged.toLocaleString(
                                            'id-ID',
                                        )}
                                    </dd>
                                </div>
                            </dl>
                            <dl className="divide-y px-4 sm:px-6">
                                {stockSummary.map(
                                    ({ label, value, sublabel }) => (
                                        <div
                                            key={label}
                                            className="flex items-center justify-between gap-3 py-3"
                                        >
                                            <dt className="text-sm font-medium">
                                                {label}
                                            </dt>
                                            <dd className="min-w-0 text-right text-sm font-semibold wrap-anywhere tabular-nums">
                                                {Number(value).toLocaleString(
                                                    'id-ID',
                                                )}{' '}
                                                <span className="text-xs font-normal text-muted-foreground">
                                                    {sublabel}
                                                </span>
                                            </dd>
                                        </div>
                                    ),
                                )}
                            </dl>
                        </div>
                    </section>

                    <div className="min-w-0 space-y-5">
                        <section className="space-y-4">
                            <h2 className="text-lg font-semibold">
                                Modul praktik
                            </h2>
                            <div className="divide-y rounded-lg border bg-card">
                                {quickActions.map((action) => {
                                    const Icon = action.icon;
                                    return (
                                        <Link
                                            key={action.href}
                                            href={action.href}
                                            className="flex min-h-14 items-center gap-3 px-4 hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                                        >
                                            <Icon
                                                className="size-5 shrink-0 text-primary"
                                                aria-hidden="true"
                                            />
                                            <span className="flex-1 text-sm font-medium">
                                                {action.label}
                                            </span>
                                            <ChevronRight
                                                className="size-4 text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                        </Link>
                                    );
                                })}
                            </div>
                        </section>
                        <StudentClassroomCard classrooms={classrooms} />
                    </div>
                </div>
            </div>
        </PracticeLayout>
    );
}
