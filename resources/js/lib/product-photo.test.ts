import { afterEach, expect, test, vi } from 'vite-plus/test';
import {
    applyForegroundMask,
    cutOutProductPhoto,
    prepareProductPhoto,
    removeUniformBackground,
} from './product-photo';

const size = 32;
type Rgb = [number, number, number];
const background: Rgb = [242, 239, 232];
const product: Rgb = [54, 88, 124];

function image(colorAt: (x: number, y: number) => Rgb) {
    const pixels = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            pixels.set([...colorAt(x, y), 255], (y * size + x) * 4);
        }
    }
    return pixels;
}

const alpha = (pixels: Uint8ClampedArray, x: number, y: number) =>
    pixels[(y * size + x) * 4 + 3];

test('cuts out the selected object while preserving its existing transparency', () => {
    const pixels = new Uint8ClampedArray([
        45, 70, 90, 255, 45, 70, 90, 128, 80, 70, 55, 255, 10, 20, 30, 255,
    ]);
    const mask = new Float32Array([1, 1, 0, 0.5]);

    expect(applyForegroundMask(pixels, mask)).toBe(true);
    expect([...pixels]).toEqual([
        45, 70, 90, 255, 45, 70, 90, 128, 80, 70, 55, 0, 10, 20, 30, 128,
    ]);
});

test('leaves the original pixels alone when no object is selected', () => {
    const pixels = image(() => product);
    const original = pixels.slice();

    expect(applyForegroundMask(pixels, new Float32Array(size ** 2))).toBe(
        false,
    );
    expect(pixels).toEqual(original);
});

test('clears a plain backdrop while preserving a matching label inside the product', () => {
    const pixels = image((x, y) => {
        if (x < 7 || x > 24 || y < 7 || y > 24 || (x === 15 && y === 15))
            return background;
        return product;
    });

    expect(removeUniformBackground(pixels, size, size)).toBe(true);
    expect(alpha(pixels, 0, 0)).toBe(0);
    expect(alpha(pixels, 6, 15)).toBe(0);
    expect(alpha(pixels, 10, 15)).toBe(255);
    expect(alpha(pixels, 15, 15)).toBe(255);
});

test('keeps the photo when the perimeter contains different background colors', () => {
    const pixels = image((x, y) => (x < 16 === y < 16 ? background : product));
    const original = pixels.slice();

    expect(removeUniformBackground(pixels, size, size)).toBe(false);
    expect(pixels).toEqual(original);
});

test('keeps a low contrast photo rather than clearing nearly the entire image', () => {
    const pixels = image((x, y) =>
        x === 15 && y === 15 ? product : background,
    );
    const original = pixels.slice();

    expect(removeUniformBackground(pixels, size, size)).toBe(false);
    expect(pixels).toEqual(original);
});

afterEach(() => vi.unstubAllGlobals());

function mockCanvas(pixels: Uint8ClampedArray, blobs: Blob[]) {
    class PhotoImage {
        naturalWidth = size;
        naturalHeight = size;
        src = '';
        async decode() {}
        removeAttribute() {}
    }

    const drawImage = vi.fn();
    const putImageData = vi.fn();
    const toBlob = vi.fn((callback: BlobCallback) =>
        callback(blobs.shift() ?? null),
    );
    const getContext = () => ({
        drawImage,
        putImageData,
        getImageData: () => ({ data: pixels }),
    });
    vi.stubGlobal('Image', PhotoImage);
    vi.stubGlobal('document', {
        createElement: () => ({ width: 0, height: 0, getContext, toBlob }),
    });
    return { drawImage, putImageData, toBlob };
}

const png = (bytes: number) =>
    new Blob([new Uint8Array(bytes)], { type: 'image/png' });
const sourceFile = () =>
    new File(['fixture'], 'barang.png', { type: 'image/png' });

test('encodes a selected item for upload with a transparent background', async () => {
    const pixels = image(() => product);
    const { putImageData, toBlob } = mockCanvas(pixels, [
        new Blob([new Uint8Array(15000)], { type: 'image/webp' }),
    ]);
    vi.stubGlobal('createImageBitmap', async () => ({ close: vi.fn() }));
    const mask = new Float32Array(size ** 2).fill(1);
    mask[0] = 0;
    const worker = {
        onmessage: null as ((event: { data: Float32Array }) => void) | null,
        postMessage() {
            this.onmessage?.({ data: mask });
        },
    };

    const result = await cutOutProductPhoto(
        sourceFile(),
        { x: 0.5, y: 0.5 },
        worker as unknown as Worker,
        new AbortController().signal,
    );

    expect(result.name).toBe('barang-tanpa-latar.webp');
    expect(result.size).toBe(15000);
    expect(putImageData).toHaveBeenCalledOnce();
    expect(toBlob).toHaveBeenCalledOnce();
    expect(alpha(pixels, 0, 0)).toBe(0);
});

test('does not encode a cutout when the user cancels during segmentation', async () => {
    const pixels = image(() => product);
    const { putImageData, toBlob } = mockCanvas(pixels, []);
    vi.stubGlobal('createImageBitmap', async () => ({ close: vi.fn() }));
    const operation = new AbortController();
    const worker = { postMessage: () => operation.abort() };

    await expect(
        cutOutProductPhoto(
            sourceFile(),
            { x: 0.5, y: 0.5 },
            worker as unknown as Worker,
            operation.signal,
        ),
    ).rejects.toHaveProperty('name', 'AbortError');

    expect(putImageData).not.toHaveBeenCalled();
    expect(toBlob).not.toHaveBeenCalled();
});

test('uses the actual PNG type and shrinks the image when a WebP encoder falls back to oversized PNG', async () => {
    const pixels = image(() => product);
    for (let x = 0; x < size; x++) {
        for (let y = 0; y < 4; y++) pixels[(y * size + x) * 4 + 3] = 0;
    }
    const { drawImage, toBlob } = mockCanvas(pixels, [
        png(2 * 1024 * 1024 + 1),
        png(24000),
    ]);

    const result = await prepareProductPhoto(
        sourceFile(),
        new AbortController().signal,
    );

    expect(result.alreadyTransparent).toBe(true);
    expect(result.cutout).toBeNull();
    expect(result.original.name).toBe('barang.png');
    expect(result.original.type).toBe('image/png');
    expect(result.original.size).toBe(24000);
    expect(toBlob.mock.calls).toHaveLength(2);
    expect(drawImage.mock.calls[1].slice(-2)).toEqual([23, 23]);
});

test('still attempts to remove an opaque backdrop around a partly transparent item', async () => {
    const pixels = image((x, y) =>
        x < 8 || x > 24 || y < 8 || y > 24 ? background : product,
    );
    pixels[(16 * size + 16) * 4 + 3] = 128;
    const { putImageData } = mockCanvas(pixels, [png(24000), png(15000)]);

    const result = await prepareProductPhoto(
        sourceFile(),
        new AbortController().signal,
    );

    expect(result.alreadyTransparent).toBe(false);
    expect(result.cutout?.size).toBe(15000);
    expect(putImageData).toHaveBeenCalledTimes(1);
    expect(alpha(pixels, 0, 0)).toBe(0);
    expect(alpha(pixels, 16, 16)).toBe(128);
});

test('keeps the compressed original if applying the background mask fails', async () => {
    const pixels = image((x, y) =>
        x < 8 || x > 24 || y < 8 || y > 24 ? background : product,
    );
    const { putImageData } = mockCanvas(pixels, [png(24000)]);
    putImageData.mockImplementation(() => {
        throw new Error('Canvas unavailable');
    });

    const result = await prepareProductPhoto(
        sourceFile(),
        new AbortController().signal,
    );

    expect(result.cutout).toBeNull();
    expect(result.original.size).toBe(24000);
});
