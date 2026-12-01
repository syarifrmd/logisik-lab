import { formatDate } from '@/lib/format';
import practice from '@/routes/practice';

export const taskModules = {
    products: {
        label: 'Data barang',
        route: practice.products.index,
        activity: 'barang baru aktif',
    },
    inbound: {
        label: 'Barang masuk',
        route: practice.inbound.index,
        activity: 'transaksi barang masuk',
    },
    outbound: {
        label: 'Barang keluar',
        route: practice.outbound.index,
        activity: 'transaksi barang keluar',
    },
    shipments: {
        label: 'Pengiriman',
        route: practice.shipments.index,
        activity: 'jadwal pengiriman aktif',
    },
    barcode: {
        label: 'Barcode',
        route: practice.barcode.index,
        activity: null,
    },
    catalog: {
        label: 'Katalog',
        route: practice.catalog.index,
        activity: null,
    },
    reports: {
        label: 'Laporan',
        route: practice.reports.index,
        activity: null,
    },
};

export type ClassroomTask = {
    id: number;
    title: string;
    instructions: string;
    module: keyof typeof taskModules;
    due_date: string | null;
    published_at: string | null;
    required_activity_count: number | null;
};

export type TaskSubmission = {
    id: number;
    note: string;
    feedback: string | null;
    status: 'submitted' | 'revision' | 'approved';
    attempt: number;
    submitted_at: string;
};

export type TaskWithProgress = ClassroomTask & {
    activity_count: number;
    submissions: TaskSubmission[];
};

export function taskStatus(
    submission?: Pick<TaskSubmission, 'status'>,
    automatic = false,
): string {
    if (!submission) return 'Belum dikumpulkan';
    return {
        submitted: 'Menunggu tinjauan',
        revision: 'Perlu revisi',
        approved: automatic ? 'Disetujui otomatis' : 'Disetujui',
    }[submission.status];
}

export function taskActivityProgress(
    task: Pick<
        TaskWithProgress,
        'activity_count' | 'required_activity_count' | 'module'
    >,
): string | null {
    if (task.required_activity_count === null) return null;

    return `${task.activity_count} / ${task.required_activity_count} ${taskModules[task.module].activity}`;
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
