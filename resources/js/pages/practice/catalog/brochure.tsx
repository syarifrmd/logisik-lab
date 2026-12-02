import { Link } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    Download,
    Grid2X2,
    List,
    RotateCcw,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import PracticeLayout from '@/layouts/practice/practice-layout';
import {
    brochureColors,
    brochureFormats,
    brochurePng,
    brochureProductDetails,
    defaultBrochureSettings,
    drawBrochure,
    loadBrochureImage,
    paginateBrochure,
} from '@/lib/catalog-brochure';
import type { BrochureProduct, BrochureSettings } from '@/lib/catalog-brochure';
import { formatRp } from '@/lib/format';
import { index } from '@/routes/practice/catalog';

type Props = {
    products: BrochureProduct[];
    filters: {
        search?: string;
        category?: string;
        per_page?: number;
        page?: number;
    };
};

const layouts = [
    { value: 'grid', label: 'Etalase', Icon: Grid2X2 },
    { value: 'list', label: 'Daftar harga', Icon: List },
] as const;

const contents = [
    ['photos', 'Foto barang'],
    ['category', 'Kategori'],
    ['code', 'Kode barang'],
    ['description', 'Spesifikasi'],
    ['unit', 'Satuan harga'],
    ['stock', 'Stok tersedia'],
] as const;

const fieldClass =
    'mt-1 block min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm';

export default function Brochure({ products, filters }: Props) {
    const [ordered, setOrdered] = useState(products);
    const hasPhotos = products.some(({ photo_url }) => Boolean(photo_url));
    const initialSettings: BrochureSettings = hasPhotos
        ? defaultBrochureSettings
        : { ...defaultBrochureSettings, layout: 'list', photos: false };
    const [settings, setSettings] = useState(initialSettings);
    const [pageIndex, setPageIndex] = useState(0);
    const [logo, setLogo] = useState<HTMLImageElement | null>(null);
    const [logoError, setLogoError] = useState('');
    const [logoLoading, setLogoLoading] = useState(false);
    const [downloadStarted, setDownloadStarted] = useState<string>();
    const logoVersion = useRef(0);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const titleId = useId();
    const pages = useMemo(
        () => paginateBrochure(ordered, settings.format, settings.layout),
        [ordered, settings.format, settings.layout],
    );
    const currentPage = pages[pageIndex];
    const request = useMemo(
        () => ({ currentPage, pageIndex, count: pages.length, settings, logo }),
        [currentPage, pageIndex, pages.length, settings, logo],
    );
    const [artifact, setArtifact] = useState<{
        request: typeof request;
        url: string | null;
        missing: boolean;
    }>();
    const images = useMemo(
        () => ({
            page: currentPage,
            decoded: new Map<string, Promise<HTMLImageElement | null>>(),
        }),
        [currentPage],
    );
    const currentArtifact =
        artifact?.request === request ? artifact : undefined;
    const format = brochureFormats[settings.format];
    const catalogUrl = index.url({
        query: { ...filters, products: ordered.map(({ id }) => id) },
    });

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !request.currentPage) return;
        const page = request.currentPage;
        let cancelled = false;
        let objectUrl: string | undefined;

        const timer = window.setTimeout(async () => {
            try {
                const pictures = request.settings.photos
                    ? await Promise.all(
                          page.map(async ({ photo_url: url }) => {
                              if (!url) return null;
                              let picture = images.decoded.get(url);
                              if (!picture) {
                                  picture = loadBrochureImage(url);
                                  images.decoded.set(url, picture);
                              }
                              return picture;
                          }),
                      )
                    : [];
                if (cancelled) return;
                drawBrochure(
                    canvas,
                    {
                        products: page,
                        number: request.pageIndex + 1,
                        count: request.count,
                    },
                    request.settings,
                    pictures,
                    request.logo,
                );
                const png = await brochurePng(canvas);
                if (cancelled) return;
                objectUrl = URL.createObjectURL(png);
                setArtifact({
                    request,
                    url: objectUrl,
                    missing:
                        request.settings.photos &&
                        page.some(
                            (product, position) =>
                                Boolean(product.photo_url) &&
                                !pictures[position],
                        ),
                });
            } catch {
                if (!cancelled)
                    setArtifact({ request, url: null, missing: false });
            }
        }, 120);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [images, request]);

    function changeSetting<Key extends keyof BrochureSettings>(
        key: Key,
        value: BrochureSettings[Key],
    ) {
        if (key === 'format' || key === 'layout') setPageIndex(0);
        setSettings((previous) => ({ ...previous, [key]: value }));
    }

    function moveProduct(position: number, offset: number) {
        setOrdered((previous) => {
            const items = [...previous];
            [items[position], items[position + offset]] = [
                items[position + offset],
                items[position],
            ];
            return items;
        });
    }

    async function chooseLogo(event: ChangeEvent<HTMLInputElement>) {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;
        const version = ++logoVersion.current;
        setLogoError('');
        if (
            !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
            file.size > 5 * 1024 * 1024
        ) {
            setLogoLoading(false);
            setLogoError('Pilih logo JPEG, PNG, atau WebP hingga 5 MB.');
            return;
        }
        setLogoLoading(true);
        const url = URL.createObjectURL(file);
        try {
            const picture = await loadBrochureImage(url);
            if (version !== logoVersion.current) return;
            setLogoLoading(false);
            if (picture) setLogo(picture);
            else setLogoError('Logo tidak dapat dibuka. Coba file lain.');
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    function clearLogo() {
        logoVersion.current += 1;
        setLogoLoading(false);
        setLogoError('');
        setLogo(null);
    }

    function resetDesign() {
        clearLogo();
        setSettings(initialSettings);
        setPageIndex(0);
    }

    return (
        <PracticeLayout title="Buat Brosur">
            <header className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b pb-4">
                <div>
                    <Link
                        href={catalogUrl}
                        className="mb-2 inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft aria-hidden="true" className="size-4" /> Ubah
                        pilihan barang
                    </Link>
                    <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                        Buat brosur
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {ordered.length} barang dipilih
                    </p>
                </div>
                {currentPage && (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={resetDesign}
                        className="min-h-11"
                    >
                        <RotateCcw aria-hidden="true" /> Atur ulang desain
                    </Button>
                )}
            </header>

            {!currentPage ? (
                <div className="rounded-xl border border-dashed p-8 text-center">
                    <p className="mb-3 text-sm text-muted-foreground">
                        Pilih barang di katalog untuk membuat brosur.
                    </p>
                    <Button asChild>
                        <Link href={catalogUrl}>Ke katalog</Link>
                    </Button>
                </div>
            ) : (
                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]">
                    <section
                        aria-labelledby={titleId}
                        className="min-w-0 overflow-hidden rounded-xl border bg-card"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3 sm:px-4">
                            <div>
                                <h2 id={titleId} className="font-semibold">
                                    Pratinjau brosur
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    {format.width} × {format.height} px
                                </p>
                            </div>
                            {currentArtifact?.url && !logoLoading ? (
                                <Button asChild className="min-h-11">
                                    <a
                                        href={currentArtifact.url}
                                        download={`brosur-${settings.format}-${pageIndex + 1}.png`}
                                        onClick={() =>
                                            setDownloadStarted(
                                                currentArtifact.url ??
                                                    undefined,
                                            )
                                        }
                                    >
                                        <Download aria-hidden="true" />{' '}
                                        {pages.length > 1
                                            ? `Unduh halaman ${pageIndex + 1} (PNG)`
                                            : 'Unduh PNG'}
                                    </a>
                                </Button>
                            ) : (
                                <Button
                                    type="button"
                                    disabled
                                    className="min-h-11"
                                >
                                    <Download aria-hidden="true" /> Unduh PNG
                                </Button>
                            )}
                        </div>
                        <figure className="bg-muted/60 p-2 sm:p-4">
                            <canvas
                                ref={canvasRef}
                                width={format.width}
                                height={format.height}
                                aria-label={`Brosur halaman ${pageIndex + 1} dari ${pages.length}`}
                                role="img"
                                className={`mx-auto block h-auto w-auto max-w-full bg-white shadow-sm ${currentArtifact ? '' : 'opacity-60'}`}
                                style={{ maxHeight: '70vh' }}
                            />
                            <figcaption className="sr-only">
                                <p>{settings.title.trim() || defaultBrochureSettings.title}</p>
                                {settings.subtitle && <p>{settings.subtitle}</p>}
                                <ul>
                                    {currentPage.map((product) => (
                                        <li key={product.id}>
                                            {product.name}. {formatRp(product.selling_price)}
                                            {settings.unit && ` per ${product.base_unit}`}.
                                            {' '}{brochureProductDetails(product, settings)}
                                            {settings.description && product.specification && <>. {product.specification}</>}
                                        </li>
                                    ))}
                                </ul>
                                {settings.footer && <p>{settings.footer}</p>}
                            </figcaption>
                        </figure>
                        <p
                            role="status"
                            className="px-3 pt-2 text-sm text-muted-foreground empty:hidden sm:px-4"
                        >
                            {!currentArtifact && 'Menyiapkan gambar…'}
                            {currentArtifact &&
                                !currentArtifact.url &&
                                'Gambar belum bisa dibuat. Coba ubah format atau muat ulang halaman.'}
                            {currentArtifact?.missing &&
                                'Sebagian foto tidak dapat dimuat. Nama dan harga barang tetap tercantum.'}
                            {currentArtifact?.url &&
                                downloadStarted === currentArtifact.url &&
                                ' Unduhan dimulai.'}
                        </p>
                        {pages.length > 1 && (
                            <nav
                                aria-label="Halaman brosur"
                                className="flex flex-wrap items-center justify-between gap-2 p-3 sm:px-4"
                            >
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    aria-label="Halaman brosur sebelumnya"
                                    disabled={pageIndex === 0}
                                    onClick={() => setPageIndex(pageIndex - 1)}
                                >
                                    <ArrowLeft />
                                </Button>
                                <span
                                    aria-live="polite"
                                    className="text-sm font-medium"
                                >
                                    Halaman {pageIndex + 1} dari {pages.length}
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    aria-label="Halaman brosur berikutnya"
                                    disabled={pageIndex === pages.length - 1}
                                    onClick={() => setPageIndex(pageIndex + 1)}
                                >
                                    <ArrowRight />
                                </Button>
                            </nav>
                        )}
                    </section>

                    <aside
                        aria-label="Pengaturan brosur"
                        className="min-w-0 space-y-4"
                    >
                        <section className="space-y-4 rounded-xl border bg-card p-4">
                            <h2 className="font-semibold">Desain brosur</h2>
                            <fieldset>
                                <legend className="text-sm font-medium">
                                    Susunan
                                </legend>
                                <div className="mt-2 grid grid-cols-2 gap-2">
                                    {layouts.map(({ value, label, Icon }) => (
                                        <Button
                                            key={value}
                                            type="button"
                                            variant={
                                                settings.layout === value
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            aria-pressed={
                                                settings.layout === value
                                            }
                                            className="h-auto min-h-11 grow flex-wrap whitespace-normal"
                                            onClick={() =>
                                                changeSetting('layout', value)
                                            }
                                        >
                                            <Icon aria-hidden="true" /> {label}
                                        </Button>
                                    ))}
                                </div>
                            </fieldset>

                            <label className="block text-sm font-medium">
                                Format gambar
                                <select
                                    value={settings.format}
                                    onChange={(e) =>
                                        changeSetting(
                                            'format',
                                            e.target
                                                .value as BrochureSettings['format'],
                                        )
                                    }
                                    className={fieldClass}
                                >
                                    {Object.entries(brochureFormats).map(
                                        ([value, option]) => (
                                            <option key={value} value={value}>
                                                {option.label}
                                            </option>
                                        ),
                                    )}
                                </select>
                            </label>

                            <fieldset>
                                <legend className="text-sm font-medium">
                                    Warna
                                </legend>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    {brochureColors.map(({ name, value }) => (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-label={name}
                                            title={name}
                                            aria-pressed={
                                                settings.color.toLowerCase() ===
                                                value.toLowerCase()
                                            }
                                            onClick={() =>
                                                changeSetting('color', value)
                                            }
                                            className="size-10 rounded-lg border-2 border-background ring-1 ring-border aria-pressed:ring-2 aria-pressed:ring-foreground"
                                            style={{ backgroundColor: value }}
                                        />
                                    ))}
                                    <input
                                        type="color"
                                        aria-label="Pilih warna sendiri"
                                        title="Pilih warna sendiri"
                                        value={settings.color}
                                        onChange={(e) =>
                                            changeSetting(
                                                'color',
                                                e.target.value,
                                            )
                                        }
                                        className="size-10 cursor-pointer rounded-lg border bg-background p-1"
                                    />
                                </div>
                            </fieldset>
                        </section>

                        <section className="space-y-3 rounded-xl border bg-card p-4">
                            <h2 className="font-semibold">Teks brosur</h2>
                            <label className="block text-sm font-medium">
                                Judul
                                <input
                                    value={settings.title}
                                    maxLength={75}
                                    onChange={(e) =>
                                        changeSetting('title', e.target.value)
                                    }
                                    className={fieldClass}
                                />
                            </label>
                            <label className="block text-sm font-medium">
                                Subjudul
                                <input
                                    value={settings.subtitle}
                                    maxLength={95}
                                    placeholder="Opsional"
                                    onChange={(e) =>
                                        changeSetting(
                                            'subtitle',
                                            e.target.value,
                                        )
                                    }
                                    className={fieldClass}
                                />
                            </label>
                            <label className="block text-sm font-medium">
                                Catatan bawah
                                <input
                                    value={settings.footer}
                                    maxLength={120}
                                    placeholder="Opsional, misalnya nama kelas"
                                    onChange={(e) =>
                                        changeSetting('footer', e.target.value)
                                    }
                                    className={fieldClass}
                                />
                            </label>
                        </section>

                        <details className="rounded-xl border bg-card px-4 py-3">
                            <summary className="cursor-pointer font-semibold">
                                Logo dan isi brosur
                            </summary>
                            <div className="mt-3 space-y-3">
                                <label className="block text-sm font-medium">
                                    Logo opsional
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={chooseLogo}
                                        className="mt-1 block w-full min-w-0 text-sm file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2"
                                    />
                                </label>
                                {logoLoading && (
                                    <p
                                        role="status"
                                        className="text-xs text-muted-foreground"
                                    >
                                        Menyiapkan logo…
                                    </p>
                                )}
                                {logoError && (
                                    <p
                                        role="alert"
                                        className="text-sm text-destructive"
                                    >
                                        {logoError}
                                    </p>
                                )}
                                {logo && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={clearLogo}
                                    >
                                        Hapus logo
                                    </Button>
                                )}
                                <fieldset className="grid grid-cols-2 gap-2 border-t pt-3">
                                    <legend className="sr-only">
                                        Informasi yang ditampilkan
                                    </legend>
                                    {contents.map(([key, label]) => (
                                        <label
                                            key={key}
                                            className="flex items-center gap-2 text-sm"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={settings[key]}
                                                onChange={(e) =>
                                                    changeSetting(
                                                        key,
                                                        e.target.checked,
                                                    )
                                                }
                                                className="size-4 accent-primary"
                                            />{' '}
                                            {label}
                                        </label>
                                    ))}
                                </fieldset>
                            </div>
                        </details>

                        <details className="rounded-xl border bg-card px-4 py-3">
                            <summary className="cursor-pointer font-semibold">
                                Urutan barang pada halaman {pageIndex + 1}
                            </summary>
                            <ol className="mt-2 divide-y">
                                {currentPage.map((product) => {
                                    const position = ordered.indexOf(product);
                                    return (
                                        <li
                                            key={product.id}
                                            className="flex items-center justify-between gap-1.5 py-1.5"
                                        >
                                            <div className="min-w-0 text-sm">
                                                <p className="font-medium wrap-anywhere">
                                                    {product.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {formatRp(
                                                        product.selling_price,
                                                    )}
                                                </p>
                                            </div>
                                            <div className="flex shrink-0">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="ghost"
                                                    aria-label={`Naikkan ${product.name}`}
                                                    disabled={position === 0}
                                                    onClick={() =>
                                                        moveProduct(
                                                            position,
                                                            -1,
                                                        )
                                                    }
                                                >
                                                    <ArrowUp />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="ghost"
                                                    aria-label={`Turunkan ${product.name}`}
                                                    disabled={
                                                        position ===
                                                        ordered.length - 1
                                                    }
                                                    onClick={() =>
                                                        moveProduct(position, 1)
                                                    }
                                                >
                                                    <ArrowDown />
                                                </Button>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                        </details>
                    </aside>
                </div>
            )}
        </PracticeLayout>
    );
}
