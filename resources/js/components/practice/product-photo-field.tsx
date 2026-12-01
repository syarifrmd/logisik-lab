import { Camera, Images, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { prepareProductPhoto } from '@/lib/product-photo';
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
    const operation = useRef<AbortController | null>(null);
    const [prepared, setPrepared] = useState<PreparedProductPhoto>();
    const [preview, setPreview] = useState<string>();
    const [error, setError] = useState<string>();
    const showCutout = value !== null && value === prepared?.cutout;
    const locked = disabled || preparing;

    useEffect(
        () => () => {
            operation.current?.abort();
        },
        [],
    );
    useEffect(() => {
        if (!value) return;
        const url = URL.createObjectURL(value);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [value]);

    async function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;

        operation.current?.abort();
        const current = new AbortController();
        operation.current = current;
        setError(undefined);
        onProcessingChange(true);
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
            if (!current.signal.aborted) {
                operation.current = null;
                onProcessingChange(false);
            }
        }
    }

    function cancelPreparation() {
        operation.current?.abort();
        operation.current = null;
        onProcessingChange(false);
    }

    const previewUrl = value ? preview : existingUrl;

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
                        Menyiapkan foto…
                    </>
                )}
            </p>
            {preparing ? (
                <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11"
                    onClick={cancelPreparation}
                >
                    Batalkan proses
                </Button>
            ) : !previewUrl ? (
                <p className="text-xs text-muted-foreground">
                    Gunakan alas polos dan sisakan jarak di sekeliling barang
                    agar latar bisa dihapus.
                </p>
            ) : null}
            {previewUrl && (
                <figure className="space-y-2">
                    <div className="grid min-h-32 place-items-center rounded-lg border bg-muted/50 p-2">
                        <img
                            src={previewUrl}
                            alt={
                                value
                                    ? 'Pratinjau foto barang'
                                    : 'Foto barang saat ini'
                            }
                            className="max-h-56 max-w-full rounded-sm object-contain"
                        />
                    </div>
                    {value && prepared && (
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
                                : prepared.cutout
                                  ? 'Latar asli'
                                  : 'Latar tidak terdeteksi sebagai alas polos'}
                        </figcaption>
                    )}
                </figure>
            )}
            {value && prepared && (
                <div className="flex flex-wrap gap-2">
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
                            {showCutout ? 'Pakai latar asli' : 'Hapus latar'}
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
                        {existingUrl ? 'Batalkan penggantian' : 'Lepas foto'}
                    </Button>
                </div>
            )}
            <InputError role="alert" message={error ?? serverError} />
        </div>
    );
}
