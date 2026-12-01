import { Link, usePage } from '@inertiajs/react';
import StudentClassroomCard from '@/components/student-classroom-card';
import type { Classroom } from '@/types/classroom';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Boxes,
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
    const statCards = [
        {
            label: 'Jumlah Barang',
            value: stats.product_count,
            sublabel: 'SKU aktif',
            icon: Package,
        },
        {
            label: 'Total Barang Masuk',
            value: stats.total_inbound,
            sublabel: 'unit masuk',
            icon: ArrowDownToLine,
        },
        {
            label: 'Total Barang Keluar',
            value: stats.total_outbound,
            sublabel: 'unit keluar',
            icon: ArrowUpFromLine,
        },
        {
            label: 'Total Stok',
            value: stats.total_stock_physical,
            sublabel: `Baik ${stats.total_stock_good} / Rusak ${stats.total_stock_damaged}`,
            icon: Boxes,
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
            <div className="space-y-5 lg:space-y-6">
                <header className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-5 sm:p-6">
                    <p className="text-sm font-medium text-primary">
                        Ruang praktik
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold tracking-tight wrap-anywhere lg:text-3xl">
                        Halo, {auth.user.name}
                    </h1>
                </header>

                <section className="overflow-hidden rounded-xl border bg-card">
                    <h2 className="border-b px-4 py-3 text-base font-semibold">
                        Ringkasan stok
                    </h2>
                    <div className="grid grid-cols-2 gap-px bg-border xl:grid-cols-4">
                        {statCards.map((card) => {
                            const Icon = card.icon;
                            return (
                                <div
                                    key={card.label}
                                    className="min-w-0 bg-card p-4"
                                >
                                    <Icon
                                        className="mb-3 size-4 text-primary"
                                        aria-hidden="true"
                                    />
                                    <p className="text-2xl font-semibold tracking-tight wrap-anywhere tabular-nums">
                                        {card.value}
                                    </p>
                                    <p className="mt-1 text-sm font-medium">
                                        {card.label}
                                    </p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        {card.sublabel}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                    <section className="overflow-hidden rounded-xl border bg-card">
                        <h2 className="border-b px-4 py-3 text-base font-semibold">
                            Akses cepat
                        </h2>
                        <div className="divide-y">
                            {quickActions.map((action) => {
                                const Icon = action.icon;
                                return (
                                    <Link
                                        key={action.href}
                                        href={action.href}
                                        className="flex min-h-14 items-center gap-3 px-4 hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                                    >
                                        <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                                            <Icon
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </span>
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
        </PracticeLayout>
    );
}
