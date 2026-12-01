import { Link, usePage } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowLeftRight,
    ArrowUpFromLine,
    BookOpen,
    ClipboardList,
    FileSpreadsheet,
    Home,
    LogOut,
    MoreHorizontal,
    Package,
    Printer,
    ScanLine,
    Truck,
    User,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import {
    Sheet,
    SheetContent,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { logout } from '@/routes';
import practice from '@/routes/practice';
import { index as tasks } from '@/routes/practice/tasks';

type NavItem = {
    label: string;
    href: string;
    icon: LucideIcon;
};

const homeItem = { label: 'Beranda', href: practice.home.url(), icon: Home };
const goodsItem = {
    label: 'Barang',
    href: practice.products.index.url(),
    icon: Package,
};
const shipmentItem = {
    label: 'Pengiriman',
    href: practice.shipments.index.url(),
    icon: Truck,
};
const receiptItem = {
    label: 'Cetak Resi',
    href: practice.shipments.receipts.url(),
    icon: Printer,
};
const taskItem = { label: 'Tugas saya', href: tasks.url(), icon: ClipboardList };

const transactionItems: NavItem[] = [
    {
        label: 'Barang Masuk',
        href: practice.inbound.index.url(),
        icon: ArrowDownToLine,
    },
    {
        label: 'Barang Keluar',
        href: practice.outbound.index.url(),
        icon: ArrowUpFromLine,
    },
];

const moreItems: NavItem[] = [
    receiptItem,
    { label: 'Katalog', href: practice.catalog.index.url(), icon: BookOpen },
    { label: 'Barcode', href: practice.barcode.index.url(), icon: ScanLine },
    {
        label: 'Laporan',
        href: practice.reports.index.url(),
        icon: FileSpreadsheet,
    },
    { label: 'Profil', href: practice.profile.url(), icon: User },
];

function isActive(url: string, item: NavItem): boolean {
    const path = url.split(/[?#]/, 1)[0].replace(/\/$/, '');

    if (item === homeItem) return path === item.href;
    if (item === shipmentItem && path === receiptItem.href) return false;

    return path === item.href || path.startsWith(`${item.href}/`);
}

const mobileItemClass =
    'flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[11px] font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary sm:text-xs';
const menuItemClass =
    'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary';

function MenuLink({ item, close }: { item: NavItem; close?: () => void }) {
    const { url } = usePage();
    const active = isActive(url, item);
    const Icon = item.icon;

    return (
        <Link
            href={item.href}
            onClick={close}
            aria-current={active ? 'page' : undefined}
            className={cn(
                menuItemClass,
                active && 'bg-primary/10 font-semibold text-primary',
            )}
        >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {item.label}
        </Link>
    );
}

function LogoutLink({ close }: { close?: () => void }) {
    return (
        <Link
            href={logout()}
            as="button"
            onClick={close}
            className={cn(menuItemClass, 'text-destructive-foreground')}
        >
            <LogOut className="size-4" aria-hidden="true" />
            Keluar
        </Link>
    );
}

function MobileLink({ item }: { item: NavItem }) {
    const { url } = usePage();
    const active = isActive(url, item);
    const Icon = item.icon;

    return (
        <Link
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
                mobileItemClass,
                active ? 'bg-primary/10 text-primary' : 'text-muted-foreground',
            )}
        >
            <Icon className="size-5" aria-hidden="true" />
            {item.label}
        </Link>
    );
}

function MobileMenu({
    label,
    icon: Icon,
    items,
    showLogout = false,
}: {
    label: string;
    icon: LucideIcon;
    items: NavItem[];
    showLogout?: boolean;
}) {
    const { url } = usePage();
    const [open, setOpen] = useState(false);
    const active = items.some((item) => isActive(url, item));
    const close = () => setOpen(false);

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        mobileItemClass,
                        active
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted-foreground',
                    )}
                >
                    <Icon className="size-5" aria-hidden="true" />
                    {label}
                </button>
            </SheetTrigger>
            <SheetContent
                side="bottom"
                aria-describedby={undefined}
                className="max-h-[85dvh] overflow-y-auto rounded-t-xl px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
            >
                <SheetTitle className="pr-8 text-lg">{label}</SheetTitle>
                <div className="grid gap-1">
                    {items.map((item) => (
                        <MenuLink key={item.href} item={item} close={close} />
                    ))}
                    {showLogout && <LogoutLink close={close} />}
                </div>
            </SheetContent>
        </Sheet>
    );
}

export function BottomNav() {
    return (
        <nav
            aria-label="Navigasi praktik"
            className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
            <div className="mx-auto flex max-w-lg gap-1 px-2 py-1">
                <MobileLink item={homeItem} />
                <MobileLink item={goodsItem} />
                <MobileMenu
                    label="Transaksi"
                    icon={ArrowLeftRight}
                    items={transactionItems}
                />
                <MobileLink item={shipmentItem} />
                <MobileMenu
                    label="Lainnya"
                    icon={MoreHorizontal}
                    items={[taskItem, ...moreItems]}
                    showLogout
                />
            </div>
        </nav>
    );
}

export function DesktopNav({
    userName,
    classroomName,
}: {
    userName: string;
    classroomName?: string;
}) {
    return (
        <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col overflow-y-auto border-r bg-card lg:flex xl:w-64">
            <Link
                href={homeItem.href}
                className="flex items-center gap-3 border-b px-5 py-5 text-lg font-semibold tracking-tight text-primary"
            >
                <img
                    src="/images/logo.png"
                    alt=""
                    className="size-9 rounded-lg object-cover"
                />
                AS LogiEdu
            </Link>
            <nav aria-label="Navigasi praktik" className="flex-1 space-y-5 p-3">
                <div className="grid gap-1">
                    {[
                        homeItem,
                        taskItem,
                        goodsItem,
                        ...transactionItems,
                        shipmentItem,
                    ].map((item) => (
                        <MenuLink key={item.href} item={item} />
                    ))}
                </div>
                <div className="grid gap-1 border-t pt-3">
                    <p className="px-3 py-1 text-xs font-semibold text-muted-foreground">
                        Lainnya
                    </p>
                    {moreItems.map((item) => (
                        <MenuLink key={item.href} item={item} />
                    ))}
                </div>
            </nav>
            <div className="space-y-2 border-t p-3">
                <div className="px-3 pt-1">
                    <p className="truncate text-sm font-semibold">{userName}</p>
                    {classroomName && (
                        <p className="truncate text-xs text-muted-foreground">
                            {classroomName}
                        </p>
                    )}
                </div>
                <LogoutLink />
            </div>
        </aside>
    );
}
