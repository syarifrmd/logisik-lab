import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, ChevronDown, ClipboardList } from 'lucide-react';
import {
    taskActivityProgress,
    taskModules,
    taskStatus,
} from '@/lib/classroom-tasks';
import type { TaskWithProgress } from '@/lib/classroom-tasks';
import { index as tasksIndex } from '@/routes/practice/tasks';

type ModuleTaskPanelData = {
    module: TaskWithProgress['module'] | null;
    tasks: (Pick<
        TaskWithProgress,
        'id' | 'title' | 'module' | 'activity_count' | 'required_activity_count'
    > & {
        submissions: Pick<TaskWithProgress['submissions'][number], 'status'>[];
    })[];
};

export default function ModuleTaskPanel() {
    const { component, props } = usePage<{
        moduleTasks?: ModuleTaskPanelData | null;
    }>();
    const panel = props.moduleTasks;
    if (!panel || panel.tasks.length === 0) return null;

    return (
        <details
            open={
                component === 'practice/home' ||
                component.endsWith('/index') ||
                undefined
            }
            className="group mb-5 rounded-lg border bg-card print:hidden"
        >
            <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm font-semibold">
                <span className="flex items-center gap-2">
                    <ClipboardList
                        aria-hidden="true"
                        className="size-4 shrink-0 text-primary"
                    />
                    {panel.module
                        ? 'Tugas ' +
                          taskModules[panel.module].label.toLowerCase()
                        : 'Tugas kelas terbaru'}
                </span>
                <span className="flex items-center gap-2 text-xs font-normal text-muted-foreground">
                    {panel.tasks.length} tugas terbaru
                    <ChevronDown
                        aria-hidden="true"
                        className="size-4 group-open:rotate-180"
                    />
                </span>
            </summary>
            <ul className="divide-y border-t">
                {panel.tasks.map((task) => (
                    <li key={task.id}>
                        <Link
                            href={tasksIndex({
                                query: { module: task.module, focus: task.id },
                            })}
                            className="flex min-h-11 items-center justify-between gap-3 px-4 py-2 hover:bg-muted/50"
                        >
                            <span className="min-w-0">
                                <span className="block text-sm font-medium wrap-anywhere">
                                    {task.title}
                                </span>
                                <span className="block text-xs text-muted-foreground">
                                    {taskStatus(
                                        task.submissions[0],
                                        task.required_activity_count !== null,
                                    )}
                                    {taskActivityProgress(task) &&
                                        ' / ' + taskActivityProgress(task)}
                                </span>
                            </span>
                            <ArrowRight
                                aria-hidden="true"
                                className="size-4 shrink-0 text-primary"
                            />
                        </Link>
                    </li>
                ))}
            </ul>
            <Link
                href={tasksIndex({
                    query: panel.module ? { module: panel.module } : undefined,
                })}
                className="inline-flex min-h-11 items-center px-4 text-sm font-medium text-primary hover:underline"
            >
                Lihat semua tugas {panel.module ? 'modul ini' : 'kelas'}
            </Link>
        </details>
    );
}
