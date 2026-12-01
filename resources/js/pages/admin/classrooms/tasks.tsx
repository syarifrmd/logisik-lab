import { Link } from '@inertiajs/react';
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import ClassroomTaskForm from '@/components/classroom-task-form';
import PaginationLinks from '@/components/pagination-links';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import AdminLayout from '@/layouts/admin-layout';
import { taskDeadline, taskModules } from '@/lib/classroom-tasks';
import type { ClassroomTask } from '@/lib/classroom-tasks';
import { show as showClassroom } from '@/routes/admin/classrooms';
import { show } from '@/routes/admin/classrooms/tasks';
import type { Classroom, PageData } from '@/types/classroom';

type Props = {
    classroom: Pick<Classroom, 'id' | 'name'>;
    studentCount: number;
    tasks: PageData<ClassroomTask & { pending_reviews_count: number }>;
};

export default function ClassroomTasks({
    classroom,
    studentCount,
    tasks,
}: Props) {
    const [createOpen, setCreateOpen] = useState(false);

    return (
        <AdminLayout title="Tugas kelas">
            <div className="space-y-5">
                <Link
                    className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-primary"
                    href={showClassroom(classroom.id)}
                >
                    <ArrowLeft aria-hidden="true" className="size-4" /> Kembali
                    ke kelas
                </Link>
                <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
                    <div className="min-w-0">
                        <h1 className="text-3xl font-semibold tracking-tight">
                            Tugas kelas
                        </h1>
                        <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
                            {classroom.name} / {studentCount} siswa
                        </p>
                    </div>
                    <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                        <DialogTrigger asChild>
                            <Button className="min-h-11">
                                <Plus aria-hidden="true" /> Buat tugas
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Buat tugas</DialogTitle>
                                <DialogDescription>
                                    Simpan sebagai draf, lalu terbitkan saat
                                    tugas siap dibuka siswa.
                                </DialogDescription>
                            </DialogHeader>
                            <ClassroomTaskForm
                                classroom={classroom.id}
                                onSaved={() => setCreateOpen(false)}
                            />
                        </DialogContent>
                    </Dialog>
                </header>
                {tasks.data.length === 0 ? (
                    <div className="rounded-lg border border-dashed bg-card p-5">
                        <p className="font-semibold">Belum ada tugas</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Buat tugas untuk mengarahkan siswa ke salah satu
                            modul praktik.
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y rounded-lg border bg-card">
                        {tasks.data.map((task) => (
                            <li key={task.id}>
                                <Link
                                    href={show([classroom.id, task.id])}
                                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary sm:grid-cols-[minmax(0,1fr)_11rem_auto]"
                                >
                                    <div className="min-w-0">
                                        <h2 className="font-semibold wrap-anywhere">
                                            {task.title}
                                        </h2>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {taskModules[task.module].label} /{' '}
                                            {taskDeadline(task.due_date)}
                                        </p>
                                    </div>
                                    <div className="col-start-1 row-start-2 text-sm sm:col-start-2 sm:row-start-1">
                                        <p
                                            className={
                                                task.published_at
                                                    ? 'text-primary'
                                                    : 'text-muted-foreground'
                                            }
                                        >
                                            {task.published_at
                                                ? 'Terbit'
                                                : 'Draf'}
                                        </p>
                                        {task.published_at &&
                                            task.pending_reviews_count > 0 && (
                                                <p className="text-xs text-muted-foreground">
                                                    {task.pending_reviews_count}{' '}
                                                    perlu ditinjau
                                                </p>
                                            )}
                                    </div>
                                    <ChevronRight
                                        aria-hidden="true"
                                        className="col-start-2 row-start-1 size-4 text-muted-foreground sm:col-start-3"
                                    />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
                <PaginationLinks page={tasks} />
            </div>
        </AdminLayout>
    );
}
