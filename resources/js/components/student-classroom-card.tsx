import { Form, usePage } from '@inertiajs/react';
import { GraduationCap } from 'lucide-react';
import ClassroomSelect from '@/components/classroom-select';
import InputError from '@/components/input-error';
import { join } from '@/routes/practice/classroom';
import type { Classroom } from '@/types/classroom';

export default function StudentClassroomCard({
    classrooms,
}: {
    classrooms: Classroom[];
}) {
    const { auth } = usePage().props;
    const classroom = auth.user.classroom;
    return (
        <section className="rounded-lg border bg-card p-4">
            <div className="flex items-start gap-3">
                <GraduationCap
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 text-primary"
                />
                <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-semibold wrap-anywhere">
                        {classroom ? classroom.name : 'Gabung kelas'}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed wrap-anywhere text-muted-foreground">
                        {classroom
                            ? `Tahun ajaran ${classroom.academic_year} / Kode ${classroom.code}`
                            : 'Pilih kelas agar guru dapat melihat hasil praktikmu.'}
                    </p>
                </div>
            </div>
            {!classroom && (
                <Form
                    {...join.form()}
                    options={{ preserveScroll: true }}
                    className="mt-4 space-y-3"
                >
                    {({ errors, processing }) => (
                        <>
                            <label htmlFor="classroom_id" className="sr-only">
                                Pilih kelas
                            </label>
                            <ClassroomSelect classrooms={classrooms} required />
                            <InputError message={errors.classroom_id} />
                            {classrooms.length === 0 && (
                                <p className="text-xs text-muted-foreground">
                                    Belum ada kelas yang dibuka. Kamu tetap
                                    dapat berlatih sambil menunggu kelas dari
                                    guru.
                                </p>
                            )}
                            <button
                                disabled={processing || classrooms.length === 0}
                                className="min-h-11 w-full rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                            >
                                Gabung Kelas
                            </button>
                        </>
                    )}
                </Form>
            )}
        </section>
    );
}
