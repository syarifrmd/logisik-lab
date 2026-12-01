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
): Promise<File> {
    const mime = transparent ? 'image/webp' : 'image/jpeg';
    let canvas = source;
    let quality = 0.88;

    for (let attempt = 0; attempt < 6; attempt++) {
        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, mime, quality),
        );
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

export async function prepareProductPhoto(
    file: File,
): Promise<PreparedProductPhoto> {
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        try {
            await image.decode();
        } catch {
            throw new Error(
                'Foto tidak dapat dibuka. Coba pilih format JPEG, PNG, atau WebP.',
            );
        }

        const scale = Math.min(
            1,
            maxEdge / Math.max(image.naturalWidth, image.naturalHeight),
        );
        const { canvas, context } = resize(
            image,
            Math.max(1, Math.round(image.naturalWidth * scale)),
            Math.max(1, Math.round(image.naturalHeight * scale)),
        );
        const data = context.getImageData(0, 0, canvas.width, canvas.height);
        const alreadyTransparent = data.data.some(
            (channel, offset) => offset % 4 === 3 && channel < 255,
        );
        const name = file.name.replace(/\.[^.]+$/, '') || 'foto-barang';
        const original = await encode(canvas, name, alreadyTransparent);

        if (
            alreadyTransparent ||
            !removeUniformBackground(data.data, canvas.width, canvas.height)
        ) {
            return { original, cutout: null, alreadyTransparent };
        }

        context.putImageData(data, 0, 0);
        try {
            const cutout = await encode(canvas, name + '-tanpa-latar', true);
            return { original, cutout, alreadyTransparent };
        } catch {
            return { original, cutout: null, alreadyTransparent };
        }
    } finally {
        URL.revokeObjectURL(url);
    }
}
