import { Link, usePage } from '@inertiajs/react';
import { BookOpen, ClipboardList } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { index as tasks } from '@/routes/practice/tasks';

const steps = [
    {
        title: 'Buka tugas dari guru',
        description:
            'Pilih Tugas saya. Buka judul tugas untuk membaca instruksi dan tenggat.',
    },
    {
        title: 'Kerjakan di modul praktik',
        description:
            'Pilih Buka modul pada tugas. Ikuti instruksi guru dan catat kode barang atau transaksi sebagai rujukan hasil.',
    },
    {
        title: 'Kumpulkan dan cek umpan balik',
        description:
            'Kembali ke Tugas saya, tulis hasil praktik, lalu kumpulkan. Jika diminta revisi, baca umpan balik guru dan kirim ulang hasilmu.',
    },
];

export default function PracticeGuide() {
    const {
        component,
        props: { auth },
    } = usePage();
    const storageKey = 'as-logiedu:practice-guide:v1:' + auth.user.id;
    const [open, setOpen] = useState(false);
    const openedAutomatically = useRef(false);

    useEffect(() => {
        if (component !== 'practice/home') return;
        try {
            if (!localStorage.getItem(storageKey)) {
                openedAutomatically.current = true;
                setOpen(true);
            }
        } catch {
            // The guide remains available from its button if storage is blocked.
        }
    }, [component, storageKey]);

    function onOpenChange(nextOpen: boolean) {
        setOpen(nextOpen);
        if (nextOpen) return;
        try {
            localStorage.setItem(storageKey, 'seen');
        } catch {
            // Storage is optional for reopening the guide.
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <div className="mb-2 flex justify-end print:hidden">
                <DialogTrigger asChild>
                    <Button variant="ghost" className="min-h-11 text-primary">
                        <BookOpen aria-hidden="true" /> Panduan
                    </Button>
                </DialogTrigger>
            </div>
            <DialogContent
                onCloseAutoFocus={(event) => {
                    if (!openedAutomatically.current) return;
                    openedAutomatically.current = false;
                    const main = document.querySelector('main');
                    if (main) {
                        event.preventDefault();
                        main.focus({ preventScroll: true });
                    }
                }}
            >
                <DialogHeader>
                    <DialogTitle>Panduan ruang praktik</DialogTitle>
                    <DialogDescription>
                        {auth.user.classroom
                            ? 'Ikuti langkah ini untuk menyelesaikan tugas dari guru.'
                            : 'Pilih kelas dari guru di Beranda. Setelah bergabung, tugas akan muncul di Tugas saya.'}
                    </DialogDescription>
                </DialogHeader>
                <ol className="list-decimal space-y-3 pl-5 text-sm marker:font-semibold marker:text-primary">
                    {steps.map((step) => (
                        <li key={step.title} className="pl-1">
                            <h3 className="font-semibold">{step.title}</h3>
                            <p className="mt-0.5 leading-relaxed text-muted-foreground">
                                {step.description}
                            </p>
                        </li>
                    ))}
                </ol>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline" className="min-h-11">
                            Tutup panduan
                        </Button>
                    </DialogClose>
                    {auth.user.classroom && (
                        <Button asChild className="min-h-11">
                            <Link
                                href={tasks()}
                                onClick={() => onOpenChange(false)}
                            >
                                <ClipboardList aria-hidden="true" /> Lihat tugas
                                saya
                            </Link>
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
