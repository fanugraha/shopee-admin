import Link from "next/link";
import { Plus, Clock } from "lucide-react";
import { Card, EmptyState, KpiCard, PageHeader, ReminderChip } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";
import { ShipActions } from "@/components/orders/ShipActions";
import { getSettings, getTodayData, itemSummary, getSessionProfile } from "@/server/queries/data";
import { formatDate, formatLongDate, formatRupiah, jackartaNowLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

function cutoffInfo(cutoff: string) {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  const [nh, nm] = parts.split(":").map(Number);
  const [ch, cm] = cutoff.split(":").map(Number);
  const nowMin = nh * 60 + nm;
  const cutoffMin = ch * 60 + cm;
  const diff = cutoffMin - nowMin;
  if (diff <= 0) {
    return `Batas kirim jam ${cutoff} sudah lewat — pesanan baru masuk jadwal kirim berikutnya.`;
  }
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  const sisa = h > 0 ? `${h} jam ${m} menit` : `${m} menit`;
  return `Batas kirim hari ini jam ${cutoff} — sisa ${sisa}`;
}

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const tab = sp.tab === "terlambat" || sp.tab === "hari_ini" ? sp.tab : "semua";
  const [{ shipList, counts, summary }, settings, session] = await Promise.all([
    getTodayData(),
    getSettings(),
    getSessionProfile(),
  ]);
  const isOwner = session?.profile?.role === "pemilik";
  const cutoff = settings.cutoff_time.slice(0, 5);
  const shown = shipList.filter((o) =>
    tab === "semua" ? true : tab === "terlambat" ? o.reminder === "terlambat" : o.reminder === "kirim_hari_ini"
  );

  return (
    <>
      <PageHeader
        title="Hari ini"
        subtitle={`${formatLongDate(new Date())} · ${jackartaNowLabel()}`}
        actions={
          <>
            <PrintButton />

            <Link href="/pesanan/baru" className="btn-primary">
              <Plus size={16} /> Tambah pesanan
            </Link>
          </>
        }
      />

      <div className="no-print flex items-start gap-3 rounded-2xl border border-ky-yellow/60 bg-ky-yellow/20 px-4 py-3">
        <Clock size={18} className="mt-0.5 shrink-0 text-ky-orange" />
        <div>
          <div className="text-sm font-semibold text-ky-brown">{cutoffInfo(cutoff)}</div>
          <div className="text-xs text-ky-muted">
            Pesanan yang masuk jam {cutoff} ke atas otomatis masuk jadwal kirim berikutnya.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Harus dikirim hari ini" value={String(counts.today)} hint={`${counts.today - counts.late} hari ini · ${counts.late} terlambat`} accent="yellow" />
        <KpiCard label="Terlambat" value={String(counts.late)} hint="Masuk jadwal sebelumnya" accent="orange" />
        <KpiCard label="Untuk besok" value={String(counts.tomorrow)} hint="Masuk setelah batas jam" accent="cream" />
        <KpiCard label="Sedang di jalan" value={String(counts.inTransit)} hint="Menunggu sampai ke pembeli" accent="white" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ky-line px-4 py-3">
          <div className="lg:hidden">
            <h2 className="text-base font-bold text-ky-brown">Kirim hari ini</h2>
            <p className="text-xs text-ky-muted">
              {formatDate(new Date(), { withYear: false })} · {shipList.length} pesanan
            </p>
          </div>
          <div className="hidden lg:block">
            <h2 className="text-sm font-bold text-ky-brown">Daftar kirim hari ini</h2>
            <p className="text-xs text-ky-muted">Tandai “Sudah dikirim” setelah paket diserahkan ke kurir.</p>
          </div>
          <div className="hidden flex-wrap items-center gap-2 lg:flex">
            {[
              { key: "semua", label: "Semua", n: counts.today },
              { key: "terlambat", label: "Terlambat", n: counts.late },
              { key: "hari_ini", label: "Hari ini", n: counts.today - counts.late },
            ].map((t) => (
              <Link
                key={t.key}
                href={t.key === "semua" ? "/" : `/?tab=${t.key}`}
                className={`chip border px-3 py-1.5 ${
                  tab === t.key ? "border-ky-orange bg-ky-orange text-white" : "border-ky-line bg-white text-ky-brown"
                }`}
              >
                {t.label} <span className={tab === t.key ? "text-white/80" : "text-ky-muted"}>{t.n}</span>
              </Link>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title={tab === "semua" ? "Tidak ada yang perlu dikirim hari ini" : "Tidak ada pesanan di saringan ini"}
              description="Semua pesanan sudah ditangani atau jadwal kirim berikutnya masih besok."
              action={<Link href="/pesanan/baru" className="btn-primary btn-sm"><Plus size={14}/> Tambah pesanan</Link>}
            />
          </div>
        ) : (
          <div className="divide-y divide-ky-line">
            {shown.map((o) => (
              <div key={o.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <ReminderChip reminder={o.reminder} />
                    <span className="font-mono text-xs text-ky-muted">{o.tracking_no ?? "Belum ada resi"}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
                    <Link href={`/pesanan/${o.id}`} className="font-semibold text-ky-brown hover:underline">
                      {o.customer_name}
                    </Link>
                    <span className="text-sm text-ky-brown/80">{itemSummary(o.order_items)}</span>
                  </div>
                  {o.note ? <div className="mt-0.5 text-xs text-ky-orange">Catatan: {o.note}</div> : null}
                </div>
                <ShipActions orderId={o.id} trackingNo={o.tracking_no} />
              </div>
            ))}
          </div>
        )}
        {counts.tomorrow > 0 ? (
          <div className="border-t border-ky-line px-4 py-3 text-xs text-ky-muted">
            {counts.tomorrow} pesanan lagi dijadwalkan besok.
          </div>
        ) : null}
      </Card>

      {isOwner ? (
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-ky-brown">Ringkasan {formatMonthFromDate(new Date())}</h2>
              <p className="text-xs text-ky-muted">Terhitung dari pesanan dan belanja bulan ini.</p>
            </div>
            <Link href="/laporan" className="text-xs font-semibold text-ky-orange hover:underline">
              Lihat laporan →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard label="Omzet" value={formatRupiah(summary.revenue)} hint="Harga jual di Shopee" accent="white" />
            <KpiCard label="Pendapatan bersih" value={formatRupiah(summary.net)} hint="Setelah potongan Shopee" accent="white" />
            <KpiCard label="Belanja" value={formatRupiah(summary.expenses)} hint="Bahan, kemasan, iklan" accent="white" />
            <KpiCard label="Untung bersih" value={formatRupiah(summary.profit)} hint="Pendapatan − belanja" accent="green" />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ky-cream px-3 py-2 text-xs">
            <span className="text-ky-brown">
              <b>Dana tertahan</b> (belum sampai ke pembeli): {formatRupiah(summary.held)}
            </span>
            {summary.topProducts.length > 0 ? (
              <span className="text-ky-muted">
                Paling laku: {summary.topProducts.map((p) => `${p.product_name} (${p.qty})`).join(" · ")}
              </span>
            ) : null}
          </div>
        </Card>
      ) : null}
    </>
  );
}

function formatMonthFromDate(d: Date): string {
  return new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", month: "long", year: "numeric" }).format(d);
}
