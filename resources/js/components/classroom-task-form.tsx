import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { taskModules } from '@/lib/classroom-tasks';
import type { ClassroomTask } from '@/lib/classroom-tasks';
import { store, update } from '@/routes/admin/classrooms/tasks';

export default function ClassroomTaskForm({
    classroom,
    task,
    onSaved,
}: {
    classroom: number;
    task?: ClassroomTask;
    onSaved: () => void;
}) {
    const [taskError, setTaskError] = useState<string>();
    const form = useForm({
        title: task?.title ?? '',
        module: task?.module ?? 'products',
        instructions: task?.instructions ?? '',
        due_date: task?.due_date ?? '',
    });

    return (
        <form
            className="grid gap-4"
            onSubmit={(event) => {
                event.preventDefault();
                setTaskError(undefined);
                const options = { preserveScroll: true, onSuccess: onSaved };
                if (task) {
                    form.patch(update.url([classroom, task.id]), {
                        ...options,
                        onError: (errors) => setTaskError(errors.task),
                    });
                } else {
                    form.post(store.url(classroom), options);
                }
            }}
        >
            <div className="grid gap-2">
                <Label htmlFor="task-title">Judul tugas</Label>
                <Input
                    id="task-title"
                    className="min-h-11"
                    required
                    maxLength={120}
                    value={form.data.title}
                    onChange={(event) =>
                        form.setData('title', event.target.value)
                    }
                />
                <InputError message={form.errors.title} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-2">
                    <Label htmlFor="task-module">Modul praktik</Label>
                    <select
                        id="task-module"
                        className="min-h-11 min-w-0 rounded-md border border-input bg-background px-3 text-sm"
                        value={form.data.module}
                        onChange={(event) =>
                            form.setData(
                                'module',
                                event.target.value as ClassroomTask['module'],
                            )
                        }
                    >
                        {Object.entries(taskModules).map(([key, module]) => (
                            <option key={key} value={key}>
                                {module.label}
                            </option>
                        ))}
                    </select>
                    <InputError message={form.errors.module} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="task-due">Tenggat (opsional, WIB)</Label>
                    <Input
                        id="task-due"
                        type="date"
                        className="min-h-11"
                        value={form.data.due_date}
                        onChange={(event) =>
                            form.setData('due_date', event.target.value)
                        }
                    />
                    <InputError message={form.errors.due_date} />
                </div>
            </div>
            <div className="grid gap-2">
                <Label htmlFor="task-instructions">
                    Instruksi dan hasil yang perlu dikumpulkan
                </Label>
                <textarea
                    id="task-instructions"
                    className="min-h-28 w-full rounded-md border border-input bg-background p-3 text-base sm:text-sm"
                    required
                    maxLength={4000}
                    value={form.data.instructions}
                    onChange={(event) =>
                        form.setData('instructions', event.target.value)
                    }
                />
                <InputError message={form.errors.instructions} />
            </div>
            <InputError role="alert" message={taskError} />
            <Button
                className="min-h-11 sm:justify-self-end"
                type="submit"
                disabled={form.processing}
            >
                {form.processing ? 'Menyimpan…' : 'Simpan draf'}
            </Button>
        </form>
    );
}
