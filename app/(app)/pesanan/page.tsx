import { Fragment } from "react";
import Link from "next/link";
import { Download, Plus, Search } from "lucide-react";
import { Card, PageHeader, StatusChip, EmptyState } from "@/components/ui";
import { listOrders, itemSummary } from "@/server/queries/data";
import { formatDateTime, formatMonth, formatRupiah, shipByLabel, jakartaDate } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

function groupByMonth<T extends { ordered_at: string }>(orders: T[]) {
  const groups = new Map<string, T[]>();
  for (const o of orders) {
    const month = jakartaDate(new Date(o.ordered_at)).slice(0, 7) + "-01";
    if (!groups.has(month)) groups.set(month, []);
    groups.get(month)!.push(o);
  }
  return [...groups.entries()].map(([key, list]) => ({ key, month: key, orders: list }));
}

const TABS: { value: string; label: string; countKey: string }[] = [
  { value: "semua", label: "Semua", countKey: "semua" },
  { value: "belum_dikirim", label: "Belum dikirim", countKey: "belum_dikirim" },
  { value: "dikirim", label: "Dikirim", countKey: "dikirim" },
  { value: "terantar", label: "Terantar", countKey: "terantar" },
  { value: "batal_retur", label: "Batal / Retur", countKey: "batal_retur" },
];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const status = (sp.status ?? "semua") as OrderStatus | "semua" | "aktif" | "batal_retur";
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page ?? "1") || 1);

  const { orders, total, perPage, statusCounts } = await listOrders({
    status: status === "batal_retur" ? "semua" : (status as OrderStatus | "semua" | "aktif"),
    q: q || undefined,
    page,
  });

  const shown = status === "batal_retur" ? orders.filter((o) => o.status === "batal" || o.status === "retur") : orders;
  const pages = Math.max(1, Math.ceil((status === "batal_retur" ? statusCounts.batal_retur : total) / perPage));
  const today = jakartaDate();

  function href(next: Partial<{ status: string; q: string; page: number }>) {
    const p = new URLSearchParams();
    const s = next.status ?? status;
    if (s !== "semua") p.set("status", s);
    const nq = next.q ?? q;
    if (nq) p.set("q", nq);
    const np = next.page ?? 1;
    if (np > 1) p.set("page", String(np));
    const qs = p.toString();
    return `/pesanan${qs ? `?${qs}` : ""}`;
  }

  return (
    <>
      <PageHeader
        title="Semua pesanan"
        subtitle="Klik pesanan untuk ubah status, isi resi, atau lihat rincian."
        actions={
          <>
            <a href="/api/export?type=orders" className="btn-secondary">
              <Download size={16} /> Unduh Excel
            </a>
            <Link href="/pesanan/baru" className="btn-primary">
              <Plus size={16} /> Tambah pesanan
            </Link>
          </>
        }
      />

      <div className="no-print flex flex-wrap items-center gap-2">
        {TABS.map((t) => {
          const active = status === t.value;
          return (
            <Link
              key={t.value}
              href={href({ status: t.value, page: 1 })}
              className={`chip border px-3 py-1.5 ${
                active ? "border-ky-orange bg-ky-orange text-white" : "border-ky-line bg-white text-ky-brown"
              }`}
            >
              {t.label}
              <span className={active ? "text-white/80" : "text-ky-muted"}>{statusCounts[t.countKey] ?? 0}</span>
            </Link>
          );
        })}
      </div>

      <form action="/pesanan" className="no-print flex gap-2">
        {status !== "semua" ? <input type="hidden" name="status" value={status} /> : null}
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ky-muted" />
          <input
            name="q"
            defaultValue={q}
            className="input pl-9"
            placeholder="Cari nama customer, no. resi, atau no. pesanan"
          />
        </div>
        <button className="btn-secondary" type="submit">Cari</button>
      </form>

      <Card className="overflow-hidden">
        {shown.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Belum ada pesanan"
              description={q ? "Coba kata kunci lain atau hapus saringan." : "Pesanan yang dicatat akan muncul di sini."}
              action={<Link href="/pesanan/baru" className="btn-primary btn-sm"><Plus size={14}/> Tambah pesanan</Link>}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse">
              <thead>
                <tr className="border-b border-ky-line bg-ky-cream/50">
                  <th className="table-head">Masuk</th>
                  <th className="table-head">No. resi</th>
                  <th className="table-head">Customer</th>
                  <th className="table-head">Produk</th>
                  <th className="table-head text-right">Harga</th>
                  <th className="table-head text-right">Pendapatan bersih</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Kirim paling lambat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ky-line">
                {groupByMonth(shown).map((group) => (
                  <Fragment key={group.key}>
                    <tr>
                      <td colSpan={8} className="bg-ky-cream/60 px-4 py-2 text-xs font-bold text-ky-brown">
                        {formatMonth(group.month)}
                      </td>
                    </tr>
                    {group.orders.map((o) => (
                      <tr key={o.id} className="hover:bg-ky-cream/40">
                        <td className="table-cell whitespace-nowrap text-xs text-ky-muted">{formatDateTime(o.ordered_at)}</td>
                        <td className="table-cell whitespace-nowrap font-mono text-xs text-ky-muted">
                          {o.tracking_no ?? "Belum ada"}
                        </td>
                        <td className="table-cell">
                          <Link href={`/pesanan/${o.id}`} className="font-semibold text-ky-brown hover:underline">
                            {o.customer_name}
                          </Link>
                        </td>
                        <td className="table-cell text-ky-brown/85">{itemSummary(o.order_items)}</td>
                        <td className="table-cell whitespace-nowrap text-right">{formatRupiah(o.gross)}</td>
                        <td className="table-cell whitespace-nowrap text-right font-semibold">{formatRupiah(o.net_income)}</td>
                        <td className="table-cell"><StatusChip status={o.status} /></td>
                        <td className="table-cell whitespace-nowrap text-xs text-ky-muted">{shipByLabel(o.ship_by, today, o.status)}</td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ky-muted">
        <span>
          Menampilkan {shown.length === 0 ? 0 : (page - 1) * perPage + 1}–{(page - 1) * perPage + shown.length} dari{" "}
          {status === "batal_retur" ? statusCounts.batal_retur : total} pesanan
        </span>
        {pages > 1 ? (
          <div className="flex gap-1">
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={href({ page: p })}
                className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                  p === page ? "border-ky-orange bg-ky-orange text-white" : "border-ky-line bg-white text-ky-brown"
                }`}
              >
                {p}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      <p className="text-xs text-ky-muted">
        Status: Belum dikirim · Dikirim · Terantar · Batal · Retur. Pesanan Batal dan Retur tidak dihitung sebagai pendapatan.
      </p>
    </>
  );
}
