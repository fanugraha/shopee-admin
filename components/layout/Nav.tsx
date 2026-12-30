"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBasket,
  PlusCircle,
  Wallet,
  BarChart3,
  Settings,
  Home,
  ReceiptText,
} from "lucide-react";

const NAV = [
  { href: "/", label: "Hari ini", icon: LayoutDashboard, match: (p: string) => p === "/" },
  { href: "/pesanan", label: "Pesanan", icon: ShoppingBasket, match: (p: string) => p.startsWith("/pesanan") && p !== "/pesanan/baru" },
  { href: "/pesanan/baru", label: "Tambah pesanan", icon: PlusCircle, match: (p: string) => p === "/pesanan/baru" },
  { href: "/belanja", label: "Belanja", icon: Wallet, match: (p: string) => p.startsWith("/belanja") },
  { href: "/laporan", label: "Laporan", icon: BarChart3, match: (p: string) => p.startsWith("/laporan") },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings, match: (p: string) => p.startsWith("/pengaturan") },
];

const MOBILE_PRIMARY = [
  { href: "/", label: "Hari ini", icon: Home, match: (p: string) => p === "/" },
  { href: "/pesanan", label: "Pesanan", icon: ReceiptText, match: (p: string) => p.startsWith("/pesanan") && p !== "/pesanan/baru" },
  { href: "/pesanan/baru", label: "Tambah", icon: PlusCircle, match: (p: string) => p === "/pesanan/baru" },
  { href: "/laporan", label: "Laporan", icon: BarChart3, match: (p: string) => p.startsWith("/laporan") },
];

export function SidebarNav({ isOwner }: { isOwner: boolean }) {
  const pathname = usePathname();
  const items = NAV.filter((n) => isOwner || !["/belanja", "/laporan", "/pengaturan"].includes(n.href));
  return (
    <nav className="no-print flex flex-col gap-1" aria-label="Menu utama">
      {items.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition ${
              active ? "bg-ky-yellow font-semibold text-ky-brown" : "text-ky-brown/75 hover:bg-ky-cream"
            }`}
          >
            <item.icon size={18} strokeWidth={2} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ isOwner }: { isOwner: boolean }) {
  const pathname = usePathname();
  const items = MOBILE_PRIMARY.filter((n) => isOwner || !["/laporan"].includes(n.href));
  return (
    <nav
      className="no-print fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-ky-line bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      aria-label="Menu bawah"
    >
      {items.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
              active ? "text-ky-orange" : "text-ky-muted"
            }`}
          >
            <item.icon size={20} strokeWidth={active ? 2.4 : 2} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileMoreNav({ isOwner }: { isOwner: boolean }) {
  const pathname = usePathname();
  const items = NAV.filter((n) => !MOBILE_PRIMARY.some((m) => m.href === n.href)).filter(
    (n) => isOwner || !["/belanja", "/pengaturan"].includes(n.href)
  );
  return (
    <div className="no-print flex gap-2 overflow-x-auto pb-2 lg:hidden">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
            item.match(pathname)
              ? "border-ky-orange bg-ky-orange text-white"
              : "border-ky-line bg-white text-ky-brown"
          }`}
        >
          <item.icon size={14} />
          {item.label}
        </Link>
      ))}
    </div>
  );
}
