import { Link, router, useForm } from '@inertiajs/react';
import { BookOpen, ChevronRight, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import AdminLayout from '@/layouts/admin-layout';
import InputError from '@/components/input-error';
import PaginationLinks from '@/components/pagination-links';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { dashboard } from '@/routes/admin';
import { show, store } from '@/routes/admin/classrooms';
import type { Classroom, PageData } from '@/types/classroom';

type Props = {
    classrooms: PageData<Classroom>;
    stats: {
        classroom_count: number;
        student_count: number;
        active_today: number;
        started_count: number;
    };
    filters: { search: string };
};
const inputClass =
    'min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm focus:border-primary focus:outline-none';

export default function Dashboard({ classrooms, stats, filters }: Props) {
    const [createOpen, setCreateOpen] = useState(false);
    const [search, setSearch] = useState(filters.search);
    const now = new Date();
    const year =
        now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
    const form = useForm({ name: '', academic_year: `${year}/${year + 1}` });
    const overview = [
        {
            label: 'Kelas dikelola',
            value: stats.classroom_count,
        },
        { label: 'Siswa terdaftar', value: stats.student_count },
        { label: 'Aktif hari ini', value: stats.active_today },
        {
            label: 'Sudah mengisi barang',
            value: stats.started_count,
        },
    ];

    return (
        <AdminLayout title="Dashboard Guru">
            <div className="space-y-6 sm:space-y-8">
                <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
                    <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                        Kelas saya
                    </h1>
                    <button
                        type="button"
                        onClick={() => setCreateOpen(true)}
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                    >
                        <Plus aria-hidden="true" className="size-4" />
                        Buat kelas
                    </button>
                </header>
                <dl
                    aria-label="Ringkasan pembelajaran"
                    className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4"
                >
                    {overview.map(({ label, value }) => (
                        <div
                            key={label}
                            className="flex min-w-0 flex-col gap-1 bg-card p-4 sm:px-5"
                        >
                            <dt className="text-sm text-muted-foreground">
                                {label}
                            </dt>
                            <dd className="mt-auto text-2xl font-semibold tracking-tight wrap-anywhere tabular-nums">
                                {value.toLocaleString('id-ID')}
                            </dd>
                        </div>
                    ))}
                </dl>
                <section className="space-y-4">
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            router.get(
                                dashboard.url(),
                                { search },
                                { preserveState: true, preserveScroll: true },
                            );
                        }}
                        className="flex max-w-md gap-2"
                    >
                        <div className="relative min-w-0 flex-1">
                            <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" />
                            <input
                                aria-label="Cari nama kelas"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Cari nama kelas..."
                                className={`${inputClass} pl-10`}
                            />
                        </div>
                        <button className="min-h-11 rounded-xl border bg-card px-4 text-sm">
                            Cari
                        </button>
                    </form>
                    {classrooms.data.length === 0 ? (
                        <div className="rounded-lg border border-dashed bg-card px-5 py-8">
                            <h3 className="font-semibold">
                                {filters.search
                                    ? 'Kelas tidak ditemukan'
                                    : 'Belum ada kelas'}
                            </h3>
                            <p className="mt-2 max-w-md text-sm text-muted-foreground">
                                {filters.search
                                    ? 'Coba kata kunci lain untuk mencari kelas.'
                                    : 'Buat kelas, lalu minta siswa memilih kelas tersebut saat mendaftar. Akun siswa lama juga dapat ditambahkan melalui email.'}
                            </p>
                        </div>
                    ) : (
                        <ul className="divide-y rounded-lg border bg-card">
                            {classrooms.data.map((classroom) => (
                                <li key={classroom.id}>
                                    <Link
                                        href={show(classroom.id)}
                                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-4 hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary sm:grid-cols-[minmax(0,1fr)_10rem_8rem_auto] sm:gap-4 sm:px-5"
                                    >
                                        <div className="flex min-w-0 items-start gap-3">
                                            <BookOpen
                                                aria-hidden="true"
                                                className="mt-0.5 hidden size-5 shrink-0 text-primary sm:block"
                                            />
                                            <div className="min-w-0">
                                                <h2 className="font-semibold wrap-anywhere">
                                                    {classroom.name}
                                                </h2>
                                                <p className="mt-0.5 text-xs wrap-anywhere text-muted-foreground">
                                                    {classroom.academic_year} /{' '}
                                                    {classroom.code}
                                                </p>
                                            </div>
                                        </div>
                                        <p
                                            className={`col-span-2 flex items-center gap-2 text-xs sm:col-auto ${classroom.is_active ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`}
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="size-1.5 shrink-0 rounded-full bg-current"
                                            />
                                            {classroom.is_active
                                                ? 'Pendaftaran dibuka'
                                                : 'Pendaftaran ditutup'}
                                        </p>
                                        <div className="col-span-2 flex flex-wrap items-baseline gap-x-2 sm:col-auto sm:block">
                                            <div>
                                                <p className="text-sm font-semibold">
                                                    {classroom.students_count}{' '}
                                                    siswa
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {
                                                        classroom.active_students_count
                                                    }{' '}
                                                    aktif hari ini
                                                </p>
                                            </div>
                                        </div>
                                        <ChevronRight
                                            aria-hidden="true"
                                            className="col-start-2 row-start-1 size-4 text-muted-foreground sm:col-start-4"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                    <PaginationLinks page={classrooms} />
                </section>
            </div>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="max-h-[85svh] overflow-y-auto rounded-2xl">
                    <DialogHeader>
                        <DialogTitle>Buat Kelas Baru</DialogTitle>
                        <DialogDescription>
                            Siswa dapat memilih kelas ini saat membuat akun.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="space-y-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            form.post(store.url(), {
                                onSuccess: () => {
                                    setCreateOpen(false);
                                    form.reset();
                                },
                            });
                        }}
                    >
                        <div className="space-y-2">
                            <label
                                htmlFor="class-name"
                                className="text-sm font-medium"
                            >
                                Nama kelas
                            </label>
                            <input
                                id="class-name"
                                autoFocus
                                required
                                maxLength={100}
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Contoh: XI Logistik 1"
                                className={inputClass}
                            />
                            <InputError message={form.errors.name} />
                        </div>
                        <div className="space-y-2">
                            <label
                                htmlFor="academic-year"
                                className="text-sm font-medium"
                            >
                                Tahun ajaran
                            </label>
                            <input
                                id="academic-year"
                                required
                                value={form.data.academic_year}
                                onChange={(event) =>
                                    form.setData(
                                        'academic_year',
                                        event.target.value,
                                    )
                                }
                                placeholder="2026/2027"
                                className={inputClass}
                            />
                            <InputError message={form.errors.academic_year} />
                        </div>
                        <button
                            disabled={form.processing}
                            className="min-h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                        >
                            {form.processing
                                ? 'Membuat kelas...'
                                : 'Buat Kelas'}
                        </button>
                    </form>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
}
