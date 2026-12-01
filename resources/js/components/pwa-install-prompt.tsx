import { useEffect, useState } from 'react';

type BeforeInstallPromptEvent = Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export default function PwaInstallPrompt() {
    const [installEvent, setInstallEvent] =
        useState<BeforeInstallPromptEvent | null>(null);

    useEffect(() => {
        const handleBeforeInstallPrompt = (event: Event) => {
            event.preventDefault();
            setInstallEvent(event as BeforeInstallPromptEvent);
        };

        window.addEventListener(
            'beforeinstallprompt',
            handleBeforeInstallPrompt,
        );

        return () =>
            window.removeEventListener(
                'beforeinstallprompt',
                handleBeforeInstallPrompt,
            );
    }, []);

    if (!installEvent) {
        return null;
    }

    async function install() {
        await installEvent?.prompt();
        await installEvent?.userChoice;
        setInstallEvent(null);
    }

    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 print:hidden">
            <button
                type="button"
                onClick={install}
                className="min-h-11 rounded-lg border bg-card px-3 text-sm font-medium text-primary hover:bg-muted"
            >
                Pasang aplikasi
            </button>
            <button
                type="button"
                onClick={() => setInstallEvent(null)}
                className="min-h-11 rounded-lg px-2 text-sm text-muted-foreground hover:bg-muted"
            >
                Nanti
            </button>
        </div>
    );
}
