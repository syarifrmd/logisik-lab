import { formatRp } from '@/lib/format';
import type { Product } from '@/types';

export type BrochureProduct = Pick<Product, 'id' | 'code' | 'name' | 'category' | 'specification' | 'base_unit' | 'selling_price' | 'photo_url' | 'stock_good'>;

export const brochureFormats = {
    portrait: {
        label: 'Poster · 4:5',
        width: 1080,
        height: 1350,
        columns: 2,
        gridRows: 2,
        listRows: 5,
    },
    square: {
        label: 'Kotak · 1:1',
        width: 1080,
        height: 1080,
        columns: 2,
        gridRows: 2,
        listRows: 4,
    },
    story: {
        label: 'Cerita · 9:16',
        width: 1080,
        height: 1920,
        columns: 2,
        gridRows: 3,
        listRows: 7,
    },
    landscape: {
        label: 'Mendatar · 16:9',
        width: 1440,
        height: 810,
        columns: 3,
        gridRows: 1,
        listRows: 2,
    },
} as const;

export const brochureColors = [
    { name: 'Hijau pinus', value: '#165346' },
    { name: 'Biru tinta', value: '#243E78' },
    { name: 'Merah bata', value: '#8C392F' },
    { name: 'Ungu plum', value: '#593A68' },
] as const;

export type BrochureSettings = {
    format: keyof typeof brochureFormats;
    layout: 'grid' | 'list';
    color: string;
    title: string;
    subtitle: string;
    footer: string;
    photos: boolean;
    category: boolean;
    code: boolean;
    description: boolean;
    unit: boolean;
    stock: boolean;
};

export const defaultBrochureSettings: BrochureSettings = {
    format: 'portrait',
    layout: 'grid',
    color: brochureColors[0].value,
    title: 'Katalog Produk',
    subtitle: '',
    footer: '',
    photos: true,
    category: true,
    code: false,
    description: false,
    unit: true,
    stock: false,
};

export function paginateBrochure<T>(
    products: T[],
    format: BrochureSettings['format'],
    layout: BrochureSettings['layout'],
): T[][] {
    const { columns, gridRows, listRows } = brochureFormats[format];
    const capacity = layout === 'grid' ? columns * gridRows : listRows;
    const pages: T[][] = [];
    for (let start = 0; start < products.length; start += capacity) {
        pages.push(products.slice(start, start + capacity));
    }
    return pages;
}

function foregroundColor(hex: string): string {
    const [red, green, blue] = [1, 3, 5].map(
        (start) => parseInt(hex.slice(start, start + 2), 16) / 255,
    );
    const linear = (channel: number) =>
        channel <= 0.04045
            ? channel / 12.92
            : ((channel + 0.055) / 1.055) ** 2.4;
    const luminance =
        linear(red) * 0.2126 + linear(green) * 0.7152 + linear(blue) * 0.0722;
    return luminance > 0.179 ? '#0B0B0B' : '#FFFFFF';
}

function fitImage(
    ctx: CanvasRenderingContext2D,
    image: HTMLImageElement,
    x: number,
    y: number,
    width: number,
    height: number,
) {
    const scale = Math.min(
        width / image.naturalWidth,
        height / image.naturalHeight,
    );
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    ctx.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h);
}

function lines(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    width: number,
    maxLines: number,
    lineHeight: number,
) {
    const words = text.trim().split(/\s+/u);
    const result: string[] = [];
    for (const word of words) {
        let current = result.at(-1);
        if (
            current !== undefined &&
            ctx.measureText(current + ' ' + word).width <= width
        ) {
            result[result.length - 1] = current + ' ' + word;
            continue;
        }
        if (result.length > maxLines) break;
        result.push('');
        current = '';
        for (const character of word) {
            if (current && ctx.measureText(current + character).width > width) {
                result[result.length - 1] = current;
                result.push('');
                current = '';
                if (result.length > maxLines) break;
            }
            current += character;
        }
        result[result.length - 1] = current;
    }
    if (result.length > maxLines) {
        const last = Array.from(result[maxLines - 1]);
        while (
            last.length &&
            ctx.measureText(last.join('') + '…').width > width
        )
            last.pop();
        result[maxLines - 1] = last.join('') + '…';
    }
    result
        .slice(0, maxLines)
        .forEach((line, index) =>
            ctx.fillText(line, x, y + index * lineHeight, width),
        );
    return Math.min(result.length, maxLines) * lineHeight;
}

type BrochurePage = {
    products: BrochureProduct[];
    number: number;
    count: number;
};

export function brochureProductDetails(product: BrochureProduct, settings: BrochureSettings): string {
    return [
        settings.category && product.category,
        settings.code && product.code,
        settings.stock &&
            (product.stock_good > 0
                ? `Stok ${product.stock_good}`
                : 'Stok habis'),
    ]
        .filter(Boolean)
        .join(' · ');
}

export function drawBrochure(
    canvas: HTMLCanvasElement,
    page: BrochurePage,
    settings: BrochureSettings,
    pictures: Array<HTMLImageElement | null>,
    logo: HTMLImageElement | null,
) {
    const format = brochureFormats[settings.format];
    canvas.width = format.width;
    canvas.height = format.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Kanvas tidak tersedia.');

    const width = 720;
    const height = (format.height * width) / format.width;
    const margin = 27;
    const gap = 13;
    const header = settings.format === 'landscape' ? 118 : 150;
    const footer = 56;
    const ink = '#17251F';
    const muted = '#48584F';
    const paper = '#F6F4EC';
    const onColor = foregroundColor(settings.color);
    const font = (size: number, weight: number) => {
        ctx.font = `${weight} ${size}px system-ui, sans-serif`;
    };
    const fill = (
        color: string,
        x: number,
        y: number,
        w: number,
        h: number,
    ) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
    };
    ctx.scale(format.width / width, format.width / width);
    ctx.textBaseline = 'top';
    fill(paper, 0, 0, width, height);
    fill(settings.color, 0, 0, width, header);
    fill(onColor, margin, 23, 35, 3);

    ctx.fillStyle = onColor;
    font(settings.format === 'landscape' ? 32 : 43, 750);
    const titleHeight = lines(
        ctx,
        settings.title.trim() || defaultBrochureSettings.title,
        margin,
        33,
        525,
        2,
        settings.format === 'landscape' ? 33 : 44,
    );
    if (settings.subtitle.trim()) {
        ctx.fillStyle = onColor;
        font(15, 500);
        lines(
            ctx,
            settings.subtitle,
            margin,
            Math.min(38 + titleHeight, header - 18),
            525,
            1,
            17,
        );
    }
    if (logo) {
        fill('#FFFFFF', width - 126, 24, 98, header - 45);
        fitImage(ctx, logo, width - 119, 30, 84, header - 57);
    } else {
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = onColor;
        ctx.strokeRect(width - 114, 25, 62, 62);
        ctx.strokeRect(width - 96, 43, 62, 62);
        ctx.globalAlpha = 1;
    }

    const grid = settings.layout === 'grid';
    const cols = grid ? Math.min(format.columns, page.products.length) : 1;
    const rows = Math.ceil(page.products.length / cols);
    const bodyTop = header + margin;
    const bodyHeight = height - bodyTop - footer - 10;
    const cellWidth = (width - 2 * margin - (cols - 1) * gap) / cols;
    const featured = grid && page.products.length === 1;
    const rowLimit = featured ? 520 : grid ? 338 : 135;
    const cellHeight = Math.min(
        rowLimit,
        (bodyHeight - (rows - 1) * gap) / rows,
    );
    const bodyOffset = Math.max(
        0,
        (bodyHeight - rows * cellHeight - (rows - 1) * gap) * 0.28,
    );

    page.products.forEach((product, index) => {
        const x = margin + (index % cols) * (cellWidth + gap);
        const y =
            bodyTop +
            bodyOffset +
            Math.floor(index / cols) * (cellHeight + gap);
        const padding = 13;
        const detail = brochureProductDetails(product, settings);
        fill('#FFFFFF', x, y, cellWidth, cellHeight);
        ctx.strokeStyle = '#D8DED3';
        ctx.strokeRect(x + 0.5, y + 0.5, cellWidth - 1, cellHeight - 1);
        const photoHeight = grid
            ? Math.max(0, cellHeight - 105 - (settings.unit ? 24 : 0) - (featured ? 12 : 0) - (settings.description ? 32 : 0))
            : cellHeight - 2 * padding;
        const photoWidth = grid ? cellWidth - 2 * padding : 104;
        const showPhoto = settings.photos && photoHeight >= 20;
        if (showPhoto) {
            const photoX = x + padding;
            const photoY = y + padding;
            fill('#EBEFE8', photoX, photoY, photoWidth, photoHeight);
            const photo = pictures[index];
            if (photo) {
                fitImage(
                    ctx,
                    photo,
                    photoX + 6,
                    photoY + 5,
                    photoWidth - 12,
                    photoHeight - 10,
                );
            } else {
                font(13, 500);
                ctx.fillStyle = muted;
                ctx.textAlign = 'center';
                ctx.fillText(
                    'Tanpa foto',
                    photoX + photoWidth / 2,
                    photoY + photoHeight / 2 - 7,
                    photoWidth - 8,
                );
                ctx.textAlign = 'left';
            }
        }

        const textX =
            x + padding + (!grid && showPhoto ? photoWidth + padding : 0);
        const priceWidth = grid ? 0 : 186;
        const textWidth = x + cellWidth - padding - textX - priceWidth;
        let textY = y + padding + (grid && showPhoto ? photoHeight + 9 : 0);
        const priceHeight = (featured ? 29 : 22) + (settings.unit ? 23 : 0);
        const priceY = grid ? y + cellHeight - padding - priceHeight : y + (cellHeight - priceHeight) / 2;
        const textEnd = grid ? priceY - 3 : y + cellHeight - 7;
        if (detail && textY + 34 < textEnd) {
            font(11, 650);
            ctx.fillStyle = muted;
            textY += lines(ctx, detail, textX, textY, textWidth, 1, 15);
        }
        const nameHeight = featured ? 27 : 20;
        font(featured ? 25 : grid ? 18 : 19, 720);
        ctx.fillStyle = ink;
        const descriptionSpace = settings.description && product.specification ? 15 : 0;
        const nameLines = textY + 2 * nameHeight + descriptionSpace <= textEnd ? 2 : 1;
        textY += lines(
            ctx,
            product.name,
            textX,
            textY,
            textWidth,
            nameLines,
            nameHeight,
        );
        if (
            settings.description &&
            product.specification &&
            textY + 15 < textEnd
        ) {
            font(11, 500);
            ctx.fillStyle = muted;
            lines(
                ctx,
                product.specification,
                textX,
                textY + 2,
                textWidth,
                textY + 29 < textEnd ? 2 : 1,
                13,
            );
        }
        const priceX = grid ? textX : x + cellWidth - padding - priceWidth + 12;
        const maxPriceWidth = x + cellWidth - padding - priceX - 9;
        fill(settings.color, priceX, priceY - 1, 3, featured ? 25 : 19);
        font(featured ? 24 : 18, 750);
        ctx.fillStyle = ink;
        ctx.fillText(
            formatRp(product.selling_price),
            priceX + 9,
            priceY,
            maxPriceWidth,
        );
        if (settings.unit) {
            font(11, 500);
            ctx.fillStyle = muted;
            lines(ctx, `per ${product.base_unit}`, priceX + 9, priceY + (featured ? 28 : 21), maxPriceWidth, 2, 12);
        }
    });

    fill('#C9D2C6', margin, height - footer, width - 2 * margin, 1);
    ctx.fillStyle = muted;
    font(13, 650);
    if (settings.footer.trim())
        lines(ctx, settings.footer, margin, height - 38, 530, 2, 15);
    ctx.textAlign = 'right';
    ctx.fillText(`${page.number} / ${page.count}`, width - margin, height - 38);
}

export async function loadBrochureImage(
    url: string,
): Promise<HTMLImageElement | null> {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = url;
    const timeout = window.setTimeout(
        () => image.removeAttribute('src'),
        10_000,
    );
    try {
        await image.decode();
        return image;
    } catch {
        return null;
    } finally {
        window.clearTimeout(timeout);
    }
}

export function brochurePng(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Gambar PNG tidak terbentuk.'));
        }, 'image/png');
    });
}
