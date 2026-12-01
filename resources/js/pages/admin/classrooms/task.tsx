import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import ClassroomTaskForm from '@/components/classroom-task-form';
import PaginationLinks from '@/components/pagination-links';
import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import AdminLayout from '@/layouts/admin-layout';
import {
    isLate,
    taskDeadline,
    taskModules,
    taskStatus,
} from '@/lib/classroom-tasks';
import type { ClassroomTask, TaskSubmission } from '@/lib/classroom-tasks';
import { index, publish, review } from '@/routes/admin/classrooms/tasks';
import { show as showStudent } from '@/routes/admin/students';
import type { Classroom, PageData } from '@/types/classroom';

type Student = { id: number; name: string; task_submissions: TaskSubmission[] };
type ReviewStatus = 'approved' | 'revision';

export default function ClassroomTaskPage({
    classroom,
    task,
    students,
}: {
    classroom: Pick<Classroom, 'id' | 'name'>;
    task: ClassroomTask;
    students: PageData<Student>;
}) {
    const [editOpen, setEditOpen] = useState(false);
    const [publishOpen, setPublishOpen] = useState(false);
    const [publishError, setPublishError] = useState<string>();
    const publication = useForm({});
    const [selected, setSelected] = useState<{
        student: Student;
        submission: TaskSubmission;
    }>();
    const evaluation = useForm({
        status: 'approved' as ReviewStatus,
        attempt: 1,
        feedback: '',
    });
    const [reviewError, setReviewError] = useState<string>();

    function startReview(
        student: Student,
        submission: TaskSubmission,
        status: ReviewStatus,
    ) {
        evaluation.setData({
            status,
            attempt: submission.attempt,
            feedback: '',
        });
        evaluation.clearErrors();
        setReviewError(undefined);
        setSelected({ student, submission });
    }

    return (
        <AdminLayout title={task.title}>
            <div className="space-y-6">
                <Link
                    className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-primary"
                    href={index(classroom.id)}
                >
                    <ArrowLeft aria-hidden="true" className="size-4" /> Kembali
                    ke tugas kelas
                </Link>
                <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
                    <div className="min-w-0">
                        <p className="mb-1 text-sm text-muted-foreground">
                            {classroom.name} /{' '}
                            {task.published_at ? 'Terbit' : 'Draf'}
                        </p>
                        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">
                            {task.title}
                        </h1>
                    </div>
                    {!task.published_at && (
                        <div className="flex flex-wrap gap-2">
                            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                                <DialogTrigger asChild>
                                    <Button
                                        className="min-h-11"
                                        variant="outline"
                                    >
                                        Edit draf
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Edit draf</DialogTitle>
                                        <DialogDescription>
                                            Perbarui tugas sebelum diterbitkan.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <ClassroomTaskForm
                                        classroom={classroom.id}
                                        task={task}
                                        onSaved={() => setEditOpen(false)}
                                    />
                                </DialogContent>
                            </Dialog>
                            <Button
                                className="min-h-11"
                                onClick={() => {
                                    setPublishError(undefined);
                                    setPublishOpen(true);
                                }}
                            >
                                Terbitkan
                            </Button>
                        </div>
                    )}
                </header>
                <section className="space-y-3 rounded-lg border bg-card p-4 sm:p-5">
                    <h2 className="font-semibold">Instruksi</h2>
                    <p className="text-sm wrap-anywhere whitespace-pre-wrap">
                        {task.instructions}
                    </p>
                    <p className="text-sm text-muted-foreground">
                        {taskModules[task.module].label} /{' '}
                        {taskDeadline(task.due_date)}
                    </p>
                </section>
                {task.published_at && (
                    <section className="space-y-3">
                        <h2 className="text-xl font-semibold">
                            Pengumpulan siswa{' '}
                            <span className="text-sm font-normal text-muted-foreground">
                                ({students.total} siswa)
                            </span>
                        </h2>
                        {students.data.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada siswa dalam kelas ini.
                            </p>
                        ) : (
                            <ul className="divide-y rounded-lg border bg-card">
                                {students.data.map((student) => {
                                    const submission =
                                        student.task_submissions[0];
                                    return (
                                        <li
                                            key={student.id}
                                            className="space-y-3 p-4 sm:p-5"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <h3 className="font-semibold wrap-anywhere">
                                                        {student.name}
                                                    </h3>
                                                    <p className="text-sm text-muted-foreground">
                                                        {taskStatus(
                                                            submission,
                                                            task.required_activity_count !==
                                                                null,
                                                        )}
                                                        {submission &&
                                                            isLate(
                                                                task.due_date,
                                                                submission.submitted_at,
                                                            ) &&
                                                            ' / Terlambat'}
                                                    </p>
                                                </div>
                                                <Button
                                                    asChild
                                                    variant="ghost"
                                                    className="min-h-11"
                                                >
                                                    <Link
                                                        href={showStudent(
                                                            student.id,
                                                        )}
                                                    >
                                                        Aktivitas praktik{' '}
                                                        <ArrowRight aria-hidden="true" />
                                                    </Link>
                                                </Button>
                                            </div>
                                            {submission && (
                                                <div className="space-y-2 rounded-md bg-muted/50 p-3 text-sm">
                                                    <p className="font-medium">
                                                        Hasil pengumpulan{' '}
                                                        {submission.attempt}
                                                    </p>
                                                    <p className="wrap-anywhere whitespace-pre-wrap">
                                                        {submission.note}
                                                    </p>
                                                    {submission.feedback && (
                                                        <p className="wrap-anywhere whitespace-pre-wrap">
                                                            <strong>
                                                                Umpan balik
                                                            </strong>
                                                            <br />
                                                            {
                                                                submission.feedback
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                            {submission?.status ===
                                                'submitted' && (
                                                <div className="flex flex-wrap gap-2">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        className="min-h-11"
                                                        onClick={() =>
                                                            startReview(
                                                                student,
                                                                submission,
                                                                'revision',
                                                            )
                                                        }
                                                    >
                                                        Minta revisi
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        className="min-h-11"
                                                        onClick={() =>
                                                            startReview(
                                                                student,
                                                                submission,
                                                                'approved',
                                                            )
                                                        }
                                                    >
                                                        Setujui
                                                    </Button>
                                                </div>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        <PaginationLinks page={students} />
                    </section>
                )}
            </div>
            <ConfirmationDialog
                open={publishOpen}
                onClose={() => setPublishOpen(false)}
                title="Terbitkan tugas?"
                description="Setelah terbit, siswa di kelas ini dapat membuka dan mengumpulkan tugas. Instruksi dan tenggat akan dikunci."
                confirmLabel="Terbitkan tugas"
                processing={publication.processing}
                error={publishError}
                onConfirm={() =>
                    publication.post(publish.url([classroom.id, task.id]), {
                        preserveScroll: true,
                        onError: (errors) => setPublishError(errors.task),
                        onSuccess: () => setPublishOpen(false),
                    })
                }
            />
            <ConfirmationDialog
                open={Boolean(selected)}
                onClose={() => setSelected(undefined)}
                title={
                    evaluation.data.status === 'approved'
                        ? 'Setujui pengumpulan?'
                        : 'Minta siswa merevisi?'
                }
                description={selected?.student.name}
                confirmLabel={
                    evaluation.data.status === 'approved'
                        ? 'Setujui tugas'
                        : 'Kirim permintaan revisi'
                }
                processing={evaluation.processing}
                error={reviewError}
                onConfirm={() => {
                    if (!selected) return;
                    evaluation.patch(
                        review.url([
                            classroom.id,
                            task.id,
                            selected.submission.id,
                        ]),
                        {
                            preserveScroll: true,
                            onError: (errors) =>
                                setReviewError(
                                    errors.feedback ?? errors.submission,
                                ),
                            onSuccess: () => setSelected(undefined),
                        },
                    );
                }}
            >
                <div className="grid gap-2">
                    <Label htmlFor="review-feedback">
                        Umpan balik{' '}
                        {evaluation.data.status === 'approved' && '(opsional)'}
                    </Label>
                    <textarea
                        id="review-feedback"
                        required={evaluation.data.status === 'revision'}
                        maxLength={2000}
                        rows={4}
                        className="w-full rounded-md border border-input bg-background p-3 text-base sm:text-sm"
                        value={evaluation.data.feedback}
                        onChange={(event) =>
                            evaluation.setData('feedback', event.target.value)
                        }
                    />
                </div>
            </ConfirmationDialog>
        </AdminLayout>
    );
}
