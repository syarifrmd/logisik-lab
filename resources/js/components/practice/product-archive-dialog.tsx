import { useForm } from '@inertiajs/react';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import practice from '@/routes/practice';
import type { Product } from '@/types';

export function ProductArchiveDialog({
    product,
    onClose,
}: {
    product: Product | null;
    onClose: () => void;
}) {
    const form = useForm({});
    const archived = Boolean(product?.archived_at);

    return (
        <ConfirmationDialog
            open={product !== null}
            onClose={onClose}
            onConfirm={() => {
                if (!product) return;
                const action = archived
                    ? practice.products.reactivate
                    : practice.products.archive;
                form.post(action.url(product.id), {
                    preserveScroll: true,
                    onSuccess: onClose,
                });
            }}
            title={archived ? 'Aktifkan kembali barang?' : 'Arsipkan barang?'}
            description={
                archived
                    ? `${product?.name} akan kembali tersedia di daftar barang aktif.`
                    : `${product?.name} akan dipindahkan ke arsip. Riwayat transaksinya tetap tersimpan.`
            }
            confirmLabel={archived ? 'Aktifkan Kembali' : 'Arsipkan Barang'}
            processing={form.processing}
        />
    );
}
