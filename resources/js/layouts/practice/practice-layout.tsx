import { Head, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { BottomNav, DesktopNav } from '@/components/practice/bottom-nav';
import ModuleTaskPanel from '@/components/practice/module-task-panel';
import PracticeGuide from '@/components/practice/practice-guide';
import { PracticeHeader } from '@/components/practice/practice-header';

type Props = {
    title?: string;
    children: ReactNode;
};

export default function PracticeLayout({ title, children }: Props) {
    const { auth } = usePage().props;
    const userName = auth?.user?.name ?? '';
    const classroomName = auth?.user?.classroom?.name;

    return (
        <>
            <Head title={title ?? 'Praktik'} />
            <div className="flex min-h-dvh flex-col bg-background lg:flex-row">
                <DesktopNav userName={userName} classroomName={classroomName} />
                <div className="min-w-0 flex-1">
                    <PracticeHeader
                        userName={userName}
                        classroomName={classroomName}
                    />
                    <main
                        tabIndex={-1}
                        className="mx-auto w-full max-w-7xl px-4 pt-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:py-8"
                    >
                        <PracticeGuide />
                        <ModuleTaskPanel />
                        {children}
                    </main>
                </div>
                <BottomNav />
            </div>
        </>
    );
}
