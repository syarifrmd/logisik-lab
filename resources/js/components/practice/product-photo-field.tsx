import { Camera, Images, LoaderCircle, ScanLine } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent, MouseEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    cutOutProductPhoto,
    prepareProductPhoto,
    startProductPhotoSegmenter,
} from '@/lib/product-photo';
import type { PreparedProductPhoto } from '@/lib/product-photo';

type Props = {
    value: File | null;
    onChange: (file: File | null) => void;
    onProcessingChange: (processing: boolean) => void;
    preparing: boolean;
    existingUrl?: string | null;
    serverError?: string;
    disabled?: boolean;
};

const center = { x: 0.5, y: 0.5 };
const selectionError =
    'Latar belum bisa dihapus. Coba pilih barang lagi atau pakai latar asli.';
const pointSteps: Record<string, [number, number]> = {
    ArrowLeft: [-0.05, 0],
    ArrowRight: [0.05, 0],
    ArrowUp: [0, -0.05],
    ArrowDown: [0, 0.05],
};

export default function ProductPhotoField({
    value,
    onChange,
    onProcessingChange,
    preparing,
    existingUrl,
    serverError,
    disabled,
}: Props) {
    const camera = useRef<HTMLInputElement>(null);
    const gallery = useRef<HTMLInputElement>(null);
    const selectionTarget = useRef<HTMLButtonElement>(null);
    const selectionTrigger = useRef<HTMLButtonElement>(null);
    const restoreSelectionFocus = useRef(false);
    const selectionHint = useId();
    const operation = useRef<AbortController | null>(null);
    const segmenter = useRef<Worker | null>(null);
    const [prepared, setPrepared] = useState<PreparedProductPhoto>();
    const [preview, setPreview] = useState<{ file: File; url: string }>();
    const [error, setError] = useState<string>();
    const [selecting, setSelecting] = useState(false);
    const [point, setPoint] = useState(center);
    const showCutout = value !== null && value === prepared?.cutout;
    const locked = disabled || preparing;
    const previewFile = selecting ? prepared?.original : value;
    const previewUrl = previewFile
        ? preview?.file === previewFile
            ? preview.url
            : undefined
        : existingUrl;

    useEffect(
        () => () => {
            operation.current?.abort();
            segmenter.current?.terminate();
        },
        [],
    );
    useEffect(() => {
        if (!previewFile) return;
        const url = URL.createObjectURL(previewFile);
        setPreview({ file: previewFile, url });
        return () => URL.revokeObjectURL(url);
    }, [previewFile]);
    useEffect(() => {
        if (selecting && previewUrl) selectionTarget.current?.focus();
        if (!selecting && restoreSelectionFocus.current) {
            restoreSelectionFocus.current = false;
            selectionTrigger.current?.focus();
        }
    }, [selecting, previewUrl]);

    function beginPreparation() {
        operation.current?.abort();
        const current = new AbortController();
        operation.current = current;
        setError(undefined);
        onProcessingChange(true);
        return current;
    }

    function finishPreparation() {
        operation.current = null;
        segmenter.current?.terminate();
        segmenter.current = null;
        onProcessingChange(false);
    }

    async function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;

        segmenter.current?.terminate();
        segmenter.current = null;
        const current = beginPreparation();
        setSelecting(false);
        try {
            const result = await prepareProductPhoto(file, current.signal);
            if (current.signal.aborted) return;
            setPrepared(result);
            onChange(result.cutout ?? result.original);
        } catch (problem) {
            if (!current.signal.aborted) {
                setError(
                    problem instanceof Error
                        ? problem.message
                        : 'Foto tidak dapat diproses.',
                );
            }
        } finally {
            if (!current.signal.aborted) finishPreparation();
        }
    }

    function cancelPreparation() {
        operation.current?.abort();
        finishPreparation();
    }

    function startSelection() {
        setError(undefined);
        setPoint(center);
        setSelecting(true);
        try {
            segmenter.current = startProductPhotoSegmenter();
        } catch {
            setError(selectionError);
        }
    }

    function moveSelection(event: KeyboardEvent<HTMLButtonElement>) {
        if (locked) return;
        const step = pointSteps[event.key];
        if (!step) return;
        event.preventDefault();
        setPoint(({ x, y }) => ({
            x: Math.max(0.01, Math.min(0.99, x + step[0])),
            y: Math.max(0.01, Math.min(0.99, y + step[1])),
        }));
    }

    async function selectItem(event: MouseEvent<HTMLButtonElement>) {
        if (!prepared || locked || operation.current) return;
        const bounds = event.currentTarget
            .querySelector('img')!
            .getBoundingClientRect();
        const selectedPoint = event.detail
            ? {
                  x: Math.max(
                      0,
                      Math.min(1, (event.clientX - bounds.left) / bounds.width),
                  ),
                  y: Math.max(
                      0,
                      Math.min(1, (event.clientY - bounds.top) / bounds.height),
                  ),
              }
            : point;

        const current = beginPreparation();

        try {
            segmenter.current ??= startProductPhotoSegmenter();
            const cutout = await cutOutProductPhoto(
                prepared.original,
                selectedPoint,
                segmenter.current,
                current.signal,
            );
            if (current.signal.aborted) return;
            setPrepared({ ...prepared, cutout });
            restoreSelectionFocus.current = true;
            setSelecting(false);
            onChange(cutout);
        } catch {
            if (!current.signal.aborted) setError(selectionError);
        } finally {
            if (!current.signal.aborted) finishPreparation();
        }
    }

    function useOriginal() {
        if (!prepared) return;
        cancelPreparation();
        restoreSelectionFocus.current = true;
        setSelecting(false);
        setError(undefined);
        onChange(prepared.original);
    }

    return (
        <div className="space-y-3">
            <input
                ref={camera}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                disabled={locked}
                onChange={selectPhoto}
            />
            <input
                ref={gallery}
                type="file"
                accept="image/*"
                className="hidden"
                disabled={locked}
                onChange={selectPhoto}
            />
            <div className="flex flex-wrap gap-2">
                <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    disabled={locked}
                    onClick={() => camera.current?.click()}
                >
                    <Camera aria-hidden="true" /> Ambil foto
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    disabled={locked}
                    onClick={() => gallery.current?.click()}
                >
                    <Images aria-hidden="true" /> Pilih dari galeri
                </Button>
            </div>
            <p
                role="status"
                className={
                    preparing
                        ? 'flex items-center gap-2 text-sm text-muted-foreground'
                        : 'sr-only'
                }
            >
                {preparing && (
                    <>
                        <LoaderCircle
                            aria-hidden="true"
                            className="size-4 animate-spin motion-reduce:animate-none"
                        />{' '}
                        {selecting
                            ? 'Memuat alat dan memisahkan barang…'
                            : 'Menyiapkan foto…'}
                    </>
                )}
            </p>
            {preparing && !selecting ? (
                <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11"
                    onClick={cancelPreparation}
                >
                    Batalkan proses
                </Button>
            ) : null}
            {previewUrl && (
                <figure className="space-y-2">
                    <div className="grid min-h-32 place-items-center rounded-lg border bg-muted/50 p-2">
                        {selecting ? (
                            <button
                                ref={selectionTarget}
                                type="button"
                                aria-label="Pilih titik pada barang"
                                aria-describedby={selectionHint}
                                aria-disabled={locked}
                                className="group relative block max-w-full cursor-crosshair rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-disabled:cursor-wait"
                                onClick={selectItem}
                                onKeyDown={moveSelection}
                            >
                                <img
                                    src={previewUrl}
                                    alt=""
                                    className="block max-h-72 max-w-full rounded-sm"
                                />
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute hidden size-5 -translate-1/2 rounded-full border-2 border-white ring-2 ring-black group-focus-visible:block"
                                    style={{
                                        left: point.x * 100 + '%',
                                        top: point.y * 100 + '%',
                                    }}
                                />
                            </button>
                        ) : (
                            <img
                                src={previewUrl}
                                alt={
                                    value
                                        ? 'Pratinjau foto barang'
                                        : 'Foto barang saat ini'
                                }
                                className="max-h-56 max-w-full rounded-sm object-contain"
                            />
                        )}
                    </div>
                    {selecting ? (
                        <figcaption
                            id={selectionHint}
                            className="text-sm text-muted-foreground"
                        >
                            Ketuk barang yang ingin dipertahankan.
                            <span className="sr-only">
                                {' '}
                                Gunakan tombol panah untuk menggeser titik, lalu
                                Enter untuk memilih.
                            </span>
                        </figcaption>
                    ) : (
                        value &&
                        prepared && (
                            <figcaption
                                className="text-xs text-muted-foreground"
                                role="status"
                            >
                                {Math.ceil(value.size / 1024).toLocaleString(
                                    'id-ID',
                                )}{' '}
                                KB
                                {' / '}
                                {showCutout || prepared.alreadyTransparent
                                    ? 'Latar transparan'
                                    : 'Latar asli'}
                            </figcaption>
                        )
                    )}
                </figure>
            )}
            {value && prepared && (
                <div className="flex flex-wrap gap-2">
                    {selecting ? (
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            disabled={disabled}
                            onClick={useOriginal}
                        >
                            Pakai latar asli
                        </Button>
                    ) : (
                        <>
                            {!prepared.alreadyTransparent && (
                                <Button
                                    ref={selectionTrigger}
                                    type="button"
                                    variant="outline"
                                    className="min-h-11"
                                    disabled={locked}
                                    onClick={startSelection}
                                >
                                    <ScanLine aria-hidden="true" />
                                    {prepared.cutout
                                        ? 'Pilih ulang barang'
                                        : 'Pilih barang untuk hapus latar'}
                                </Button>
                            )}
                            {prepared.cutout && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="min-h-11"
                                    disabled={locked}
                                    onClick={() =>
                                        onChange(
                                            showCutout
                                                ? prepared.original
                                                : prepared.cutout,
                                        )
                                    }
                                >
                                    {showCutout
                                        ? 'Pakai latar asli'
                                        : 'Hapus latar'}
                                </Button>
                            )}
                            <Button
                                type="button"
                                variant="ghost"
                                className="min-h-11"
                                disabled={locked}
                                onClick={() => {
                                    onChange(null);
                                    setPrepared(undefined);
                                    setError(undefined);
                                }}
                            >
                                {existingUrl
                                    ? 'Batalkan penggantian'
                                    : 'Lepas foto'}
                            </Button>
                        </>
                    )}
                </div>
            )}
            <InputError role="alert" message={error ?? serverError} />
        </div>
    );
}
