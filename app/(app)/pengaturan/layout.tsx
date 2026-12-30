import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionProfile } from "@/server/queries/data";

const TABS = [
  { href: "/pengaturan", label: "Toko & potongan" },
  { href: "/pengaturan/produk", label: "Produk & harga" },
  { href: "/pengaturan/jadwal", label: "Jadwal kirim" },
  { href: "/pengaturan/kategori", label: "Kategori belanja" },
  { href: "/pengaturan/akun", label: "Akun" },
];

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionProfile();
  if (session?.profile?.role !== "pemilik") redirect("/");

  return (
    <>
      <div className="no-print flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className="chip border border-ky-line bg-white px-3 py-1.5 text-ky-brown hover:bg-ky-cream">
            {t.label}
          </Link>
        ))}
      </div>
      {children}
    </>
  );
}
