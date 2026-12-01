import { Head, Link, usePage } from '@inertiajs/react';
import { Boxes, ArrowRight, Truck, FileSpreadsheet } from 'lucide-react';
import PwaInstallPrompt from '@/components/pwa-install-prompt';
import { dashboard, login, register } from '@/routes';

export default function Welcome() {
    const { auth } = usePage().props;
    const isLoggedIn = !!auth?.user;
    const continueLabel = {
        superadmin: 'Kelola guru',
        admin: 'Buka Dashboard Guru',
        student: 'Lanjutkan Praktik',
    }[auth?.user?.role ?? 'student'];

    const features = [
        {
            icon: Boxes,
            label: 'Barang dan stok',
            desc: 'Catat barang masuk, barang keluar, serta kondisi stok.',
        },
        {
            icon: Truck,
            label: 'Pengiriman',
            desc: 'Atur muatan dan jadwal, lalu cetak resi.',
        },
        {
            icon: FileSpreadsheet,
            label: 'Laporan dan barcode',
            desc: 'Buat barcode barang dan unduh laporan Excel.',
        },
    ];

    return (
        <>
            <Head title="AS LogiEdu" />
            <div className="flex min-h-svh flex-col">
                <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6 sm:py-4">
                    <span className="flex items-center gap-2 text-base font-semibold tracking-tight sm:text-lg">
                        <img
                            src="/images/logo.png"
                            alt=""
                            className="size-8 shrink-0 rounded-md object-cover sm:size-9"
                        />
                        <span>AS LogiEdu</span>
                    </span>
                    {isLoggedIn ? (
                        <Link
                            href={dashboard()}
                            className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-primary hover:bg-muted sm:px-4"
                        >
                            {continueLabel}
                        </Link>
                    ) : (
                        <div className="flex gap-1 sm:gap-2">
                            <Link
                                href={login()}
                                className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium hover:bg-muted sm:px-4"
                            >
                                Masuk
                            </Link>
                            <Link
                                href={register()}
                                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-2 text-sm font-semibold text-primary hover:bg-muted sm:px-4"
                            >
                                Daftar
                            </Link>
                        </div>
                    )}
                </header>

                <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10 sm:px-6 sm:py-16">
                    <div className="grid w-full gap-10 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:items-center lg:gap-16">
                        <section>
                            <h1 className="max-w-xl text-4xl leading-[1.06] font-semibold tracking-tight sm:text-6xl">
                                Praktik manajemen logistik
                            </h1>
                            <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
                                Catat stok, jadwalkan pengiriman, dan buat
                                laporan. Guru dapat memantau hasil praktik dari
                                daftar kelas.
                            </p>
                            <Link
                                href={isLoggedIn ? dashboard() : login()}
                                className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                {isLoggedIn ? continueLabel : 'Mulai Praktik'}
                                <ArrowRight
                                    aria-hidden="true"
                                    className="size-4"
                                />
                            </Link>
                        </section>
                        <section className="rounded-lg border bg-card">
                            <h2 className="border-b border-l-4 border-b-border border-l-primary px-4 py-4 text-base font-semibold sm:px-5">
                                Modul praktik
                            </h2>
                            <ul className="divide-y px-4 sm:px-5">
                                {features.map((feature) => {
                                    const Icon = feature.icon;
                                    return (
                                        <li
                                            key={feature.label}
                                            className="flex gap-3 py-4"
                                        >
                                            <Icon
                                                aria-hidden="true"
                                                className="mt-0.5 size-5 shrink-0 text-primary"
                                            />
                                            <div>
                                                <h3 className="text-sm font-semibold">
                                                    {feature.label}
                                                </h3>
                                                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                                                    {feature.desc}
                                                </p>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    </div>
                </main>

                <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-4 py-4 text-xs text-muted-foreground sm:px-6">
                    <p>AS LogiEdu</p>
                    <PwaInstallPrompt />
                </footer>
            </div>
        </>
    );
}
