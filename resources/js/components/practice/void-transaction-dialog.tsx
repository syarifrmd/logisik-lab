import { useForm } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';

export function VoidTransactionDialog({
    action,
    reference,
    direction,
}: {
    action: string;
    reference: string;
    direction: 'inbound' | 'outbound';
}) {
    const [open, setOpen] = useState(false);
    const reasonId = useId();
    const form = useForm({ reason: '' });
    const [submitError, setSubmitError] = useState('');

    function close() {
        setOpen(false);
        form.resetAndClearErrors();
        setSubmitError('');
    }

    return (
        <>
            <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full border-destructive text-destructive"
                onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    setOpen(true);
                }}
            >
                <AlertTriangle aria-hidden="true" /> Batalkan Transaksi
            </Button>
            <ConfirmationDialog
                open={open}
                onClose={close}
                onConfirm={() =>
                    form.post(action, {
                        preserveScroll: true,
                        onSuccess: close,
                        onError: (errors) => setSubmitError(errors.void ?? ''),
                    })
                }
                title="Batalkan transaksi?"
                description={`${reference} akan ditandai sebagai dibatalkan. ${direction === 'inbound' ? 'Stok akan dikurangi sesuai jumlah penerimaan.' : 'Stok yang dikeluarkan akan ditambahkan kembali.'}`}
                confirmLabel="Batalkan Transaksi"
                destructive
                processing={form.processing}
                error={submitError}
            >
                <div className="grid gap-2 text-sm">
                    <label htmlFor={reasonId} className="font-medium">Alasan pembatalan</label>
                    <textarea
                        id={reasonId}
                        rows={3}
                        required
                        readOnly={form.processing}
                        minLength={5}
                        maxLength={500}
                        value={form.data.reason}
                        onChange={(event) => setDataReason(event.target.value)}
                        aria-invalid={Boolean(form.errors.reason)}
                        aria-describedby={form.errors.reason ? `${reasonId}-error` : undefined}
                        className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-primary"
                    />
                    {form.errors.reason && (
                        <span id={`${reasonId}-error`} role="alert" className="text-xs text-destructive">
                            {form.errors.reason}
                        </span>
                    )}
                </div>
            </ConfirmationDialog>
        </>
    );

    function setDataReason(value: string) {
        form.setData('reason', value);
        form.clearErrors('reason');
        setSubmitError('');
    }
}
