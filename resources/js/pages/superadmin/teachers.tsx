import { Head, router, useForm } from '@inertiajs/react';
import { Search, UserPlus } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PaginationLinks from '@/components/pagination-links';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { access, index, store, update } from '@/routes/superadmin/teachers';
import type { PageData } from '@/types/classroom';

type Teacher = {
    id: number;
    name: string;
    email: string;
    suspended_at: string | null;
    teaching_classrooms_count: number;
};

function TeacherForm({
    teacher,
    onSaved,
}: {
    teacher?: Teacher;
    onSaved: () => void;
}) {
    const form = useForm({
        name: teacher?.name ?? '',
        email: teacher?.email ?? '',
        password: '',
        password_confirmation: '',
    });

    return (
        <form
            className="grid gap-4"
            onSubmit={(event) => {
                event.preventDefault();
                const options = { preserveScroll: true, onSuccess: onSaved };
                if (teacher) {
                    form.patch(update.url(teacher.id), options);
                } else {
                    form.post(store.url(), options);
                }
            }}
        >
            <div className="grid gap-2">
                <Label htmlFor="teacher-name">Nama guru</Label>
                <Input
                    id="teacher-name"
                    className="min-h-11"
                    required
                    maxLength={255}
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                />
                <InputError message={form.errors.name} />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="teacher-email">Alamat email</Label>
                <Input
                    id="teacher-email"
                    className="min-h-11"
                    type="email"
                    required
                    maxLength={255}
                    value={form.data.email}
                    onChange={(event) =>
                        form.setData('email', event.target.value)
                    }
                />
                <InputError message={form.errors.email} />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="teacher-password">
                    {teacher ? 'Kata sandi baru (opsional)' : 'Kata sandi awal'}
                </Label>
                <PasswordInput
                    id="teacher-password"
                    className="min-h-11"
                    autoComplete="new-password"
                    required={!teacher}
                    value={form.data.password}
                    onChange={(event) =>
                        form.setData('password', event.target.value)
                    }
                />
                <InputError message={form.errors.password} />
            </div>
            {(!teacher || form.data.password !== '') && (
                <div className="grid gap-2">
                    <Label htmlFor="teacher-confirm-password">
                        Ulangi kata sandi
                    </Label>
                    <PasswordInput
                        id="teacher-confirm-password"
                        className="min-h-11"
                        autoComplete="new-password"
                        required
                        value={form.data.password_confirmation}
                        onChange={(event) =>
                            form.setData(
                                'password_confirmation',
                                event.target.value,
                            )
                        }
                    />
                </div>
            )}
            {teacher && (
                <p className="text-xs text-muted-foreground">
                    Jika email atau kata sandi berubah, guru harus login ulang.
                </p>
            )}
            <Button
                className="min-h-11 sm:justify-self-end"
                type="submit"
                disabled={form.processing}
            >
                {teacher ? 'Simpan perubahan' : 'Buat akun guru'}
            </Button>
        </form>
    );
}

export default function Teachers({
    teachers,
    filters,
}: {
    teachers: PageData<Teacher>;
    filters: { search: string; status: string };
}) {
    const [search, setSearch] = useState(filters.search);
    const [status, setStatus] = useState(filters.status);
    const [formTarget, setFormTarget] = useState<Teacher | 'new'>();
    const [accessTarget, setAccessTarget] = useState<Teacher>();
    const [accessError, setAccessError] = useState<string>();
    const [updatingAccess, setUpdatingAccess] = useState(false);
    const suspending = accessTarget?.suspended_at === null;

    return (
        <>
            <Head title="Kelola guru" />
            <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
                <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
                    <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                        Kelola guru
                    </h1>
                    <Button
                        className="min-h-11"
                        onClick={() => setFormTarget('new')}
                    >
                        <UserPlus aria-hidden="true" /> Tambah guru
                    </Button>
                </header>
                <form
                    className="flex flex-wrap items-end gap-2"
                    onSubmit={(event) => {
                        event.preventDefault();
                        router.get(
                            index.url(),
                            { search, status },
                            { preserveScroll: true },
                        );
                    }}
                >
                    <div className="relative w-full sm:max-w-xs">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <Input
                            type="search"
                            aria-label="Cari guru"
                            placeholder="Cari nama atau email guru"
                            className="min-h-11 bg-card pl-9"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                    <select
                        aria-label="Status guru"
                        className="min-h-11 min-w-0 rounded-md border border-input bg-card px-2 text-sm"
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
                    >
                        <option value="">Semua status</option>
                        <option value="active">Aktif</option>
                        <option value="suspended">Nonaktif</option>
                    </select>
                    <Button
                        className="min-h-11"
                        variant="outline"
                        type="submit"
                    >
                        Cari
                    </Button>
                </form>
                {teachers.data.length > 0 ? (
                    <ul className="divide-y rounded-lg border bg-card">
                        {teachers.data.map((teacher) => (
                            <li
                                key={teacher.id}
                                className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                            >
                                <div className="min-w-0">
                                    <h2 className="font-semibold wrap-anywhere">
                                        {teacher.name}
                                    </h2>
                                    <p className="mt-0.5 text-sm wrap-anywhere text-muted-foreground">
                                        {teacher.email}
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                                        <span
                                            className={
                                                teacher.suspended_at
                                                    ? 'font-medium text-muted-foreground'
                                                    : 'font-medium text-primary'
                                            }
                                        >
                                            {teacher.suspended_at
                                                ? 'Nonaktif'
                                                : 'Aktif'}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {teacher.teaching_classrooms_count}{' '}
                                            kelas
                                        </span>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        variant="outline"
                                        className="min-h-11"
                                        aria-label={`Edit akun ${teacher.name}`}
                                        onClick={() => setFormTarget(teacher)}
                                    >
                                        Edit akun
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        className="min-h-11"
                                        onClick={() => {
                                            setAccessTarget(teacher);
                                            setAccessError(undefined);
                                        }}
                                    >
                                        {teacher.suspended_at
                                            ? 'Aktifkan'
                                            : 'Nonaktifkan'}
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="rounded-lg border border-dashed bg-card p-5">
                        <p className="font-semibold">
                            {filters.search || filters.status
                                ? 'Guru tidak ditemukan'
                                : 'Belum ada akun guru'}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {filters.search || filters.status
                                ? 'Coba ubah pencarian atau status.'
                                : 'Tambahkan akun agar guru bisa masuk dan membuat kelas.'}
                        </p>
                    </div>
                )}
                <PaginationLinks page={teachers} />
            </div>
            <Dialog
                open={formTarget !== undefined}
                onOpenChange={(open) => {
                    if (!open) setFormTarget(undefined);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {formTarget === 'new'
                                ? 'Tambah akun guru'
                                : 'Edit akun guru'}
                        </DialogTitle>
                        <DialogDescription>
                            {formTarget === 'new'
                                ? 'Guru memakai email dan kata sandi ini untuk masuk.'
                                : 'Perbarui nama, email, atau kata sandi akun.'}
                        </DialogDescription>
                    </DialogHeader>
                    {formTarget && (
                        <TeacherForm
                            key={formTarget === 'new' ? 'new' : formTarget.id}
                            teacher={
                                formTarget === 'new' ? undefined : formTarget
                            }
                            onSaved={() => setFormTarget(undefined)}
                        />
                    )}
                </DialogContent>
            </Dialog>
            <ConfirmationDialog
                open={accessTarget !== undefined}
                onClose={() => setAccessTarget(undefined)}
                title={
                    suspending
                        ? 'Nonaktifkan akun guru?'
                        : 'Aktifkan akun guru?'
                }
                description={
                    suspending
                        ? `${accessTarget?.name} akan keluar dari sesi aktif. Siswa tetap bisa mengakses kelasnya.`
                        : `${accessTarget?.name} dapat masuk lagi menggunakan kata sandinya.`
                }
                confirmLabel={suspending ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                destructive={suspending}
                processing={updatingAccess}
                error={accessError}
                onConfirm={() => {
                    if (!accessTarget) return;
                    setUpdatingAccess(true);
                    router.patch(
                        access.url(accessTarget.id),
                        { suspended: suspending },
                        {
                            preserveScroll: true,
                            onSuccess: () => setAccessTarget(undefined),
                            onError: (errors) =>
                                setAccessError(errors.suspended),
                            onFinish: () => setUpdatingAccess(false),
                        },
                    );
                }}
            />
        </>
    );
}
