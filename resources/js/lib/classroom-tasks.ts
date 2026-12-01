import { formatDate } from '@/lib/format';
import practice from '@/routes/practice';

export const taskModules = {
    products: { label: 'Data barang', route: practice.products.index },
    inbound: { label: 'Barang masuk', route: practice.inbound.index },
    outbound: { label: 'Barang keluar', route: practice.outbound.index },
    shipments: { label: 'Pengiriman', route: practice.shipments.index },
    barcode: { label: 'Barcode', route: practice.barcode.index },
    catalog: { label: 'Katalog', route: practice.catalog.index },
    reports: { label: 'Laporan', route: practice.reports.index },
};

export type ClassroomTask = {
    id: number;
    title: string;
    instructions: string;
    module: keyof typeof taskModules;
    due_date: string | null;
    published_at: string | null;
};

export type TaskSubmission = {
    id: number;
    note: string;
    feedback: string | null;
    status: 'submitted' | 'revision' | 'approved';
    attempt: number;
    submitted_at: string;
};

export function taskStatus(submission?: TaskSubmission): string {
    if (!submission) return 'Belum dikumpulkan';
    return {
        submitted: 'Menunggu tinjauan',
        revision: 'Perlu revisi',
        approved: 'Disetujui',
    }[submission.status];
}

export function taskDeadline(date: string | null): string {
    return date
        ? 'Tenggat ' + formatDate(date + 'T00:00:00') + ', 23.59 WIB'
        : 'Tanpa tenggat';
}

export function isLate(date: string | null, submittedAt: string): boolean {
    return (
        date !== null &&
        Date.parse(submittedAt) > Date.parse(date + 'T23:59:59.999+07:00')
    );
}
