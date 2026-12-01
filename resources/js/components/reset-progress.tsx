import { Form, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { resetProgress as resetStudent } from '@/routes/admin/students';
import { home } from '@/routes/practice';
import { resetProgress as resetOwn } from '@/routes/profile';

export function ResetProgressDialog({
    student,
    onReset,
}: {
    student?: { id: number; name: string };
    onReset?: () => void;
}) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant={student ? 'outline' : 'destructive'}
                    className="min-h-11"
                    data-test="reset-progress-button"
                >
                    {student ? 'Reset progres siswa' : 'Reset progres'}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Reset progres praktik dan tugas?</DialogTitle>
                    <DialogDescription>
                        {student
                            ? `Data praktik ${student.name} dan pengumpulan tugasnya di kelas ini akan dihapus permanen.`
                            : 'Data praktik, pengumpulan tugas, dan umpan balik Anda akan dihapus permanen.'}{' '}
                        Akun, keanggotaan kelas, dan tugas yang diberikan tetap
                        tersedia.
                    </DialogDescription>
                </DialogHeader>
                <Form
                    {...(student
                        ? resetStudent.form(student.id)
                        : resetOwn.form())}
                    options={{ preserveScroll: true }}
                    onError={() => passwordInput.current?.focus()}
                    onSuccess={() => {
                        setOpen(false);
                        onReset?.();
                    }}
                    resetOnSuccess
                    className="space-y-4"
                >
                    {({ resetAndClearErrors, processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="reset-progress-password">
                                    {student
                                        ? 'Kata sandi akun guru'
                                        : 'Kata sandi akun Anda'}
                                </Label>
                                <PasswordInput
                                    id="reset-progress-password"
                                    name="password"
                                    ref={passwordInput}
                                    autoComplete="current-password"
                                    className="min-h-11"
                                    required
                                />
                                <InputError
                                    role="alert"
                                    message={errors.password}
                                />
                            </div>
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="min-h-11"
                                        disabled={processing}
                                        onClick={() => resetAndClearErrors()}
                                    >
                                        Batal
                                    </Button>
                                </DialogClose>
                                <Button
                                    variant="destructive"
                                    type="submit"
                                    className="min-h-11"
                                    disabled={processing}
                                    data-test="confirm-reset-progress-button"
                                >
                                    {processing
                                        ? 'Mereset…'
                                        : 'Ya, reset progres'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

export default function ResetProgress({
    showSuccess = false,
}: {
    showSuccess?: boolean;
}) {
    const [successOpen, setSuccessOpen] = useState(showSuccess);

    useEffect(() => {
        setSuccessOpen(showSuccess);
    }, [showSuccess]);

    function returnToHome() {
        setSuccessOpen(false);
        router.visit(home());
    }

    return (
        <div className="space-y-4">
            <Heading
                variant="small"
                title="Reset progres praktik dan tugas"
                description="Hapus data barang, transaksi, pengiriman, dan hasil pengumpulan untuk mengulang latihan."
            />
            <ResetProgressDialog onReset={() => setSuccessOpen(true)} />
            <Dialog
                open={successOpen}
                onOpenChange={(open) => {
                    if (!open) returnToHome();
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Progres berhasil direset</DialogTitle>
                        <DialogDescription>
                            Data latihan dan pengumpulan sudah dihapus. Tugas
                            kelas dapat dikerjakan kembali.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            className="min-h-11"
                            onClick={returnToHome}
                        >
                            Kembali ke Beranda
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
