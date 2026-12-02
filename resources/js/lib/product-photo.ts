const uploadLimit = 2 * 1024 * 1024;
const maxEdge = 1600;
const extensions: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
};

export type PreparedProductPhoto = {
    original: File;
    cutout: File | null;
    alreadyTransparent: boolean;
};

export function applyForegroundMask(
    pixels: Uint8ClampedArray,
    mask: Float32Array,
): boolean {
    if (mask.length * 4 !== pixels.length) return false;

    let hasForeground = false;
    let hasBackground = false;
    for (const confidence of mask) {
        if (!Number.isFinite(confidence)) return false;
        if (confidence >= 0.5) hasForeground = true;
        else hasBackground = true;
    }
    if (!hasForeground || !hasBackground) return false;

    for (let index = 0; index < mask.length; index++) {
        const alpha = index * 4 + 3;
        pixels[alpha] *= Math.min(1, Math.max(0, mask[index]));
    }

    return true;
}

export function removeUniformBackground(
    pixels: Uint8ClampedArray,
    width: number,
    height: number,
): boolean {
    // A matching color inside the item survives unless it connects to the frame.
    const border: number[] = [];
    for (let x = 0; x < width; x++) {
        border.push(x, (height - 1) * width + x);
    }
    for (let y = 1; y < height - 1; y++) {
        border.push(y * width, y * width + width - 1);
    }

    function median(channel: number): number {
        const values = border
            .map((index) => pixels[index * 4 + channel])
            .sort((left, right) => left - right);
        return values[Math.floor(values.length / 2)];
    }

    const red = median(0);
    const green = median(1);
    const blue = median(2);

    function distanceSquared(index: number): number {
        const offset = index * 4;
        return (
            (pixels[offset] - red) ** 2 +
            (pixels[offset + 1] - green) ** 2 +
            (pixels[offset + 2] - blue) ** 2
        );
    }

    if (
        border.filter((index) => distanceSquared(index) <= 32 ** 2).length <
        border.length * 0.8
    ) {
        return false;
    }

    const area = width * height;
    const background = new Uint8Array(area);
    const queue = new Uint32Array(area);
    let tail = 0;

    function enqueue(index: number): void {
        if (!background[index] && distanceSquared(index) <= 42 ** 2) {
            background[index] = 1;
            queue[tail++] = index;
        }
    }

    for (const index of border) enqueue(index);

    for (let head = 0; head < tail; head++) {
        const index = queue[head];
        const x = index % width;
        if (x > 0) enqueue(index - 1);
        if (x < width - 1) enqueue(index + 1);
        if (index >= width) enqueue(index - width);
        if (index < area - width) enqueue(index + width);
    }

    if (tail < area * 0.08 || tail > area * 0.96) return false;

    for (let index = 0; index < tail; index++) {
        pixels[queue[index] * 4 + 3] = 0;
    }

    return true;
}

function resize(source: CanvasImageSource, width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Browser tidak dapat menyiapkan foto.');
    context.drawImage(source, 0, 0, width, height);
    return { canvas, context };
}

async function encode(
    source: HTMLCanvasElement,
    name: string,
    transparent: boolean,
    signal: AbortSignal,
): Promise<File> {
    const mime = transparent ? 'image/webp' : 'image/jpeg';
    let canvas = source;
    let quality = 0.88;

    for (let attempt = 0; attempt < 6; attempt++) {
        signal.throwIfAborted();
        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, mime, quality),
        );
        signal.throwIfAborted();
        if (
            blob &&
            extensions[blob.type] &&
            blob.size > 0 &&
            blob.size <= uploadLimit
        ) {
            return new File([blob], name + '.' + extensions[blob.type], {
                type: blob.type,
            });
        }

        if (blob?.type === mime && quality > 0.6) {
            quality -= 0.15;
        } else {
            canvas = resize(
                canvas,
                Math.max(1, Math.round(canvas.width * 0.72)),
                Math.max(1, Math.round(canvas.height * 0.72)),
            ).canvas;
        }
    }

    throw new Error('Foto masih lebih dari 2 MB. Coba foto lain.');
}

async function drawPhoto(file: File, signal: AbortSignal) {
    signal.throwIfAborted();
    const url = URL.createObjectURL(file);
    const image = new Image();
    const releaseImage = () => image.removeAttribute('src');
    signal.addEventListener('abort', releaseImage, { once: true });
    try {
        image.src = url;
        try {
            await image.decode();
        } catch {
            signal.throwIfAborted();
            throw new Error(
                'Foto tidak dapat dibuka. Coba pilih format JPEG, PNG, atau WebP.',
            );
        }

        const scale = Math.min(
            1,
            maxEdge / Math.max(image.naturalWidth, image.naturalHeight),
        );
        return resize(
            image,
            Math.max(1, Math.round(image.naturalWidth * scale)),
            Math.max(1, Math.round(image.naturalHeight * scale)),
        );
    } finally {
        signal.removeEventListener('abort', releaseImage);
        releaseImage();
        URL.revokeObjectURL(url);
    }
}

export async function prepareProductPhoto(
    file: File,
    signal: AbortSignal,
): Promise<PreparedProductPhoto> {
    const { canvas, context } = await drawPhoto(file, signal);
    signal.throwIfAborted();
    const name = file.name.replace(/\.[^.]+$/, '') || 'foto-barang';
    let data: ImageData;
    try {
        data = context.getImageData(0, 0, canvas.width, canvas.height);
    } catch {
        const original = await encode(canvas, name, true, signal);
        return { original, cutout: null, alreadyTransparent: false };
    }

    let hasAlpha = false;
    let clearPixels = 0;
    for (let offset = 3; offset < data.data.length; offset += 4) {
        const alpha = data.data[offset];
        if (alpha < 255) hasAlpha = true;
        if (alpha < 16) clearPixels++;
    }
    const alreadyTransparent =
        clearPixels >= canvas.width * canvas.height * 0.08;
    const original = await encode(canvas, name, hasAlpha, signal);

    try {
        if (
            alreadyTransparent ||
            !removeUniformBackground(data.data, canvas.width, canvas.height)
        ) {
            return { original, cutout: null, alreadyTransparent };
        }

        context.putImageData(data, 0, 0);
        const cutout = await encode(
            canvas,
            name + '-tanpa-latar',
            true,
            signal,
        );
        return { original, cutout, alreadyTransparent };
    } catch {
        signal.throwIfAborted();
        return { original, cutout: null, alreadyTransparent };
    }
}

export function startProductPhotoSegmenter(): Worker {
    return new Worker(
        new URL('./product-photo-segmenter.ts', import.meta.url),
        {
            type: 'module',
        },
    );
}

export async function cutOutProductPhoto(
    original: File,
    point: { x: number; y: number },
    worker: Worker,
    signal: AbortSignal,
): Promise<File> {
    const { canvas, context } = await drawPhoto(original, signal);
    const image = await createImageBitmap(canvas);
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(95_000)]);
    let removeAbortListener: (() => void) | undefined;
    let mask: Float32Array;
    try {
        deadline.throwIfAborted();
        mask = await new Promise<Float32Array>((resolve, reject) => {
            const abort = () => reject(deadline.reason);
            deadline.addEventListener('abort', abort, { once: true });
            removeAbortListener = () =>
                deadline.removeEventListener('abort', abort);
            const failed = () =>
                reject(new Error('Could not segment product photo.'));
            worker.onerror = failed;
            worker.onmessage = ({ data }: MessageEvent<unknown>) => {
                if (data instanceof Float32Array) resolve(data);
                else failed();
            };
            worker.postMessage({ image, point }, [image]);
        });
    } finally {
        removeAbortListener?.();
        worker.onerror = null;
        worker.onmessage = null;
        image.close();
    }
    signal.throwIfAborted();
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);

    if (!applyForegroundMask(pixels.data, mask)) {
        throw new Error(
            'Barang belum terpisah dari latar. Coba pilih bagian lain pada barang.',
        );
    }

    context.putImageData(pixels, 0, 0);
    const name = original.name.replace(/\.[^.]+$/, '') || 'foto-barang';
    return encode(canvas, name + '-tanpa-latar', true, signal);
}
