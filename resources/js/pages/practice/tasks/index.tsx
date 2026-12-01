import { Link, useForm } from '@inertiajs/react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import PaginationLinks from '@/components/pagination-links';
import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { Label } from '@/components/ui/label';
import PracticeLayout from '@/layouts/practice/practice-layout';
import {
    isLate,
    taskActivityProgress,
    taskDeadline,
    taskModules,
    taskStatus,
} from '@/lib/classroom-tasks';
import type { TaskWithProgress } from '@/lib/classroom-tasks';
import { home } from '@/routes/practice';
import { index, submit } from '@/routes/practice/tasks';
import type { Classroom, PageData } from '@/types/classroom';

function TaskItem({
    task,
    focused,
}: {
    task: TaskWithProgress;
    focused: boolean;
}) {
    const submission = task.submissions[0];
    const canSubmit = !submission || submission.status === 'revision';
    const target = task.required_activity_count;
    const ready = target === null || task.activity_count >= target;
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [submitError, setSubmitError] = useState<string>();
    const form = useForm({ note: submission?.note ?? '', attempt: 0 });
    const module = taskModules[task.module];

    return (
        <li>
            <details className="group" open={focused || undefined}>
                <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary sm:grid-cols-[minmax(0,1fr)_11rem_auto] [&::-webkit-details-marker]:hidden">
                    <div className="min-w-0">
                        <p className="font-semibold wrap-anywhere">
                            {task.title}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {module.label} / {taskDeadline(task.due_date)}
                        </p>
                    </div>
                    <p className="col-start-1 row-start-2 text-sm text-primary sm:col-start-2 sm:row-start-1">
                        {taskStatus(submission, target !== null)}
                        {submission &&
                            isLate(task.due_date, submission.submitted_at) &&
                            ' / Terlambat'}
                    </p>
                    <ChevronDown
                        aria-hidden="true"
                        className="col-start-2 row-start-1 size-5 text-muted-foreground group-open:rotate-180 sm:col-start-3"
                    />
                </summary>
                <div className="space-y-3 border-t px-4 py-4">
                    <h2 className="text-sm font-semibold">Instruksi</h2>
                    <p className="text-sm wrap-anywhere whitespace-pre-wrap">
                        {task.instructions}
                    </p>
                    {target !== null && (
                        <div className="rounded-md border bg-muted/40 p-3 text-sm">
                            <p className="font-medium">
                                {taskActivityProgress(task)}
                            </p>
                            {canSubmit && (
                                <p className="text-muted-foreground">
                                    {ready
                                        ? 'Target tercapai. Tugas siap dikumpulkan.'
                                        : 'Selesaikan target di modul praktik untuk membuka pengumpulan.'}
                                </p>
                            )}
                        </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                        <Button asChild className="min-h-11" variant="outline">
                            <Link href={module.route()}>
                                Buka modul <ArrowRight aria-hidden="true" />
                            </Link>
                        </Button>
                        {canSubmit && (
                            <Button
                                className="min-h-11"
                                type="button"
                                disabled={!ready}
                                onClick={() => {
                                    setSubmitError(undefined);
                                    form.setData(
                                        'attempt',
                                        submission?.attempt ?? 0,
                                    );
                                    setConfirmOpen(true);
                                }}
                            >
                                {submission
                                    ? 'Kirim revisi'
                                    : 'Kumpulkan tugas'}
                            </Button>
                        )}
                    </div>
                    {submission && (submission.note || submission.feedback) && (
                        <div className="space-y-2 rounded-md bg-muted/50 p-3 text-sm">
                            <p className="font-semibold">
                                Hasil pengumpulan {submission.attempt}
                            </p>
                            <p className="wrap-anywhere whitespace-pre-wrap">
                                {submission.note}
                            </p>
                            {submission.feedback && (
                                <p className="wrap-anywhere whitespace-pre-wrap">
                                    <strong>Umpan balik guru</strong>
                                    <br />
                                    {submission.feedback}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </details>
            <ConfirmationDialog
                open={confirmOpen && canSubmit}
                onClose={() => setConfirmOpen(false)}
                title={submission ? 'Kirim revisi?' : 'Kumpulkan tugas?'}
                description={
                    target === null
                        ? task.title
                        : 'Aplikasi akan memeriksa target praktik dan menyetujui tugas jika target terpenuhi.'
                }
                confirmLabel={submission ? 'Kirim revisi' : 'Kumpulkan tugas'}
                processing={form.processing}
                error={submitError}
                onConfirm={() =>
                    form.post(submit.url(task.id), {
                        preserveScroll: true,
                        onError: (errors) =>
                            setSubmitError(
                                errors.note ??
                                    errors.submission ??
                                    errors.attempt,
                            ),
                        onSuccess: () => setConfirmOpen(false),
                    })
                }
            >
                <div className="grid gap-2">
                    <Label htmlFor={`submission-note-${task.id}`}>
                        Catatan hasil praktik {target !== null && '(opsional)'}
                    </Label>
                    <textarea
                        id={`submission-note-${task.id}`}
                        required={target === null}
                        maxLength={2000}
                        rows={4}
                        className="w-full rounded-md border border-input bg-background p-3 text-base sm:text-sm"
                        value={form.data.note}
                        onChange={(event) =>
                            form.setData('note', event.target.value)
                        }
                    />
                </div>
            </ConfirmationDialog>
        </li>
    );
}

export default function StudentTasks({
    classroom,
    tasks,
    module,
    focus,
}: {
    classroom: Pick<Classroom, 'id' | 'name'> | null;
    tasks: PageData<TaskWithProgress>;
    module: TaskWithProgress['module'] | null;
    focus: number;
}) {
    return (
        <PracticeLayout title="Tugas saya">
            <div className="space-y-5">
                <header className="border-b pb-5">
                    <h1 className="text-3xl font-semibold tracking-tight">
                        Tugas saya
                    </h1>
                    {classroom && (
                        <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
                            {classroom.name}
                        </p>
                    )}
                    {module && (
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                            <span>Modul {taskModules[module].label}</span>
                            <Link
                                href={index()}
                                className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
                            >
                                Lihat semua tugas
                            </Link>
                        </div>
                    )}
                </header>
                {tasks.data.length === 0 ? (
                    <div className="space-y-3 rounded-lg border border-dashed bg-card p-5">
                        <p className="font-semibold">
                            {classroom
                                ? 'Belum ada tugas dari guru'
                                : 'Kamu belum bergabung dengan kelas'}
                        </p>
                        {!classroom && (
                            <Button asChild className="min-h-11">
                                <Link href={home()}>
                                    Ke beranda untuk memilih kelas
                                </Link>
                            </Button>
                        )}
                    </div>
                ) : (
                    <ul className="divide-y rounded-lg border bg-card">
                        {tasks.data.map((task) => (
                            <TaskItem
                                key={task.id}
                                task={task}
                                focused={focus === task.id}
                            />
                        ))}
                    </ul>
                )}
                <PaginationLinks page={tasks} />
            </div>
        </PracticeLayout>
    );
}
