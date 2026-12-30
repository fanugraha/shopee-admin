import Link from "next/link";
import { LogOut } from "lucide-react";
import { logout } from "@/server/actions/auth";
import { BottomNav, MobileMoreNav, SidebarNav } from "./Nav";
import type { Profile } from "@/lib/types";

export function AppShell({ profile, children, logoUrl }: { profile: Profile; children: React.ReactNode; logoUrl?: string | null }) {
  const isOwner = profile.role === "pemilik";
  const initial = (profile.full_name || "A").trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen lg:flex">
      <aside className="no-print sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-4 border-r border-ky-line bg-white p-4 lg:flex">
        <Link href="/" className="flex items-center gap-3 px-1 pb-2">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="Logo toko" className="h-10 w-10 rounded-xl border border-ky-line object-cover" />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ky-yellow text-sm font-extrabold text-ky-brown">
              KY
            </span>
          )}
          <span>
            <span className="block text-[15px] font-bold leading-5 text-ky-brown">Kunyah Yuk!</span>
            <span className="block text-xs text-ky-muted">Admin toko</span>
          </span>
        </Link>

        <SidebarNav isOwner={isOwner} />

        <div className="mt-auto border-t border-ky-line pt-3">
          <div className="flex items-center gap-2 px-1 py-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ky-cream text-xs font-bold text-ky-brown">
              {initial}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ky-brown">{profile.full_name}</span>
              <span className="block text-xs capitalize text-ky-muted">{profile.role}</span>
            </span>
            <form action={logout}>
              <button type="submit" aria-label="Keluar" className="rounded-lg p-2 text-ky-muted hover:bg-ky-cream hover:text-ky-brown">
                <LogOut size={18} />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-24 lg:pb-10">
        <header className="no-print flex items-center justify-between border-b border-ky-line bg-white px-4 py-3 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Logo toko" className="h-8 w-8 rounded-lg border border-ky-line object-cover" />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ky-yellow text-xs font-extrabold text-ky-brown">
                KY
              </span>
            )}
            <span className="text-sm font-bold text-ky-brown">Kunyah Yuk! Admin</span>
          </Link>
          <form action={logout}>
            <button type="submit" aria-label="Keluar" className="rounded-lg p-2 text-ky-muted">
              <LogOut size={18} />
            </button>
          </form>
        </header>

        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-5 lg:px-8 lg:py-8">
          <MobileMoreNav isOwner={isOwner} />
          {children}
        </div>
      </div>

      <BottomNav isOwner={isOwner} />
    </div>
  );
}
