import { useRef } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type Props = {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: ReactNode;
    confirmLabel: string;
    destructive?: boolean;
    processing?: boolean;
    error?: string | null;
    children?: ReactNode;
};

export function ConfirmationDialog({ open, onClose, onConfirm, title, description, confirmLabel, destructive, processing, error, children }: Props) {
    const cancel = useRef<HTMLButtonElement>(null);
    const titleElement = useRef<HTMLHeadingElement>(null);
    const previousFocus = useRef<HTMLElement | null>(null);
    const page = useRef<HTMLElement | null>(null);

    return (
        <Dialog open={open} onOpenChange={(next) => { if (!next && !processing) onClose(); }}>
            <DialogContent
                className="max-w-md data-[state=closed]:animate-none"
                showCloseButton={!processing}
                onOpenAutoFocus={(event) => {
                    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
                    page.current = document.querySelector('main');
                    event.preventDefault();
                    (children ? titleElement.current : cancel.current)?.focus();
                }}
                onCloseAutoFocus={(event) => {
                    const target = previousFocus.current?.isConnected && previousFocus.current !== document.body ? previousFocus.current : page.current;
                    if (target?.isConnected) {
                        event.preventDefault();
                        target.focus({ preventScroll: true });
                    }
                }}
            >
                <DialogHeader className="pr-8 text-left">
                    <DialogTitle ref={titleElement} tabIndex={-1} className="leading-snug wrap-anywhere">{title}</DialogTitle>
                    <DialogDescription className="leading-relaxed wrap-anywhere">{description}</DialogDescription>
                </DialogHeader>
                <form aria-busy={processing} className="space-y-4" onSubmit={(event) => {
                    event.preventDefault();
                    if (!processing) onConfirm();
                }}>
                    {children}
                    {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive wrap-anywhere">{error}</p>}
                    <DialogFooter>
                        <Button ref={cancel} type="button" variant="outline" className="min-h-11" disabled={processing} onClick={onClose}>Kembali</Button>
                        <Button type="submit" variant={destructive ? 'destructive' : 'default'} className="min-h-11 whitespace-normal" disabled={processing}>
                            {processing ? 'Memproses…' : confirmLabel}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
