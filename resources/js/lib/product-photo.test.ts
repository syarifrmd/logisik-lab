import { expect, test } from 'vite-plus/test';
import { removeUniformBackground } from './product-photo';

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
