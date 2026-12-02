import { expect, test } from 'vite-plus/test';
import { paginateBrochure } from './catalog-brochure';

test('splits an etalase into pages without dropping or reordering items', () => {
    const items = ['Buku', 'Pulpen', 'Map', 'Penggaris', 'Kertas', 'Spidol'];

    expect(paginateBrochure(items, 'portrait', 'grid')).toEqual([
        ['Buku', 'Pulpen', 'Map', 'Penggaris'],
        ['Kertas', 'Spidol'],
    ]);
});

test('uses roomier rows for a landscape price list and allows an empty selection', () => {
    expect(paginateBrochure([1, 2, 3], 'landscape', 'list')).toEqual([
        [1, 2],
        [3],
    ]);
    expect(paginateBrochure([], 'story', 'grid')).toEqual([]);
});
