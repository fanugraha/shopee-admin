import Link from "next/link";
import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { Card, EmptyState, KpiCard, PageHeader } from "@/components/ui";
import { getReport, getSessionProfile, type ReportPeriod } from "@/server/queries/data";
import { formatRupiah, percent } from "@/lib/money";
import { formatDate, formatMonth } from "@/lib/format";

export const dynamic = "force-dynamic";

const PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: "bulan", label: "Bulan ini" },
  { value: "3bulan", label: "3 bulan" },
  { value: "tahun", label: "Tahun ini" },
];

const PERIOD_LABEL: Record<ReportPeriod, string> = {
  bulan: "bulan ini",
  "3bulan": "3 bulan terakhir",
  tahun: "tahun ini",
};

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string }>;
}) {
  const session = await getSessionProfile();
  if (session?.profile?.role !== "pemilik") redirect("/");

  const sp = await searchParams;
  const period: ReportPeriod = sp.periode === "3bulan" || sp.periode === "tahun" ? sp.periode : "bulan";
  const { range, monthly, current, held, productSales, expenses, expenseByCategory } = await getReport(period);

  const totals = monthly.reduce(
    (acc, m) => ({
      items_sold: acc.items_sold + Number(m.items_sold),
      gross: acc.gross + Number(m.gross),
      net_income: acc.net_income + Number(m.net_income),
      expenses: acc.expenses + Number(m.expenses),
      profit: acc.profit + Number(m.profit),
    }),
    { items_sold: 0, gross: 0, net_income: 0, expenses: 0, profit: 0 }
  );

  return (
    <>
      <PageHeader
        title="Laporan"
        subtitle={`${formatMonth(range.start)} · terhitung sendiri dari pesanan dan belanja`}
        actions={
          <a href="/api/export?type=laporan" className="btn-secondary">
            <Download size={16} /> Unduh Excel
          </a>
        }
      />

      <div className="no-print flex flex-wrap items-center gap-2">
        {PERIODS.map((p) => (
          <Link
            key={p.value}
            href={`/laporan?periode=${p.value}`}
            className={`chip border px-3 py-1.5 ${
              period === p.value
                ? "border-ky-orange bg-ky-orange text-white"
                : "border-ky-line bg-white text-ky-brown hover:bg-ky-cream"
            }`}
          >
            {p.label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard label="Omzet" value={formatRupiah(current.gross)} hint="Harga jual di Shopee" accent="yellow" />
        <KpiCard label="Pendapatan bersih" value={formatRupiah(current.net_income)} hint="Setelah potongan Shopee" accent="cream" />
        <KpiCard label="Belanja" value={formatRupiah(current.expenses)} hint="Bahan, kemasan, iklan" accent="white" />
        <KpiCard label="Untung bersih" value={formatRupiah(current.profit)} hint={`${percent(current.profit, current.gross)} dari omzet`} accent="green" />
        <KpiCard label="Dana tertahan" value={formatRupiah(held)} hint="Cair setelah barang sampai" accent="orange" />
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-ky-line px-4 py-3">
          <h2 className="text-sm font-bold text-ky-brown">Per bulan · {PERIOD_LABEL[period]}</h2>
        </div>
        {monthly.length === 0 ? (
          <div className="p-4">
            <EmptyState title="Belum ada data laporan" description="Laporan muncul setelah ada pesanan atau belanja." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse">
              <thead>
                <tr className="border-b border-ky-line bg-ky-cream/50">
                  <th className="table-head">Bulan</th>
                  <th className="table-head text-right">Terjual</th>
                  <th className="table-head text-right">Omzet</th>
                  <th className="table-head text-right">Pendapatan bersih</th>
                  <th className="table-head text-right">Belanja</th>
                  <th className="table-head text-right">Untung bersih</th>
                  <th className="table-head text-right">Untung %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ky-line">
                {monthly.map((m) => (
                  <tr key={m.month}>
                    <td className="table-cell font-medium">{formatMonth(m.month)}</td>
                    <td className="table-cell text-right">{m.items_sold}</td>
                    <td className="table-cell text-right">{formatRupiah(m.gross)}</td>
                    <td className="table-cell text-right">{formatRupiah(m.net_income)}</td>
                    <td className="table-cell text-right">{formatRupiah(m.expenses)}</td>
                    <td className={`table-cell text-right font-semibold ${m.profit < 0 ? "text-ky-red" : ""}`}>{formatRupiah(m.profit)}</td>
                    <td className="table-cell text-right text-xs text-ky-muted">{percent(m.profit, m.gross)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ky-line bg-ky-cream/40 font-bold">
                  <td className="table-cell">Total</td>
                  <td className="table-cell text-right">{totals.items_sold}</td>
                  <td className="table-cell text-right">{formatRupiah(totals.gross)}</td>
                  <td className="table-cell text-right">{formatRupiah(totals.net_income)}</td>
                  <td className="table-cell text-right">{formatRupiah(totals.expenses)}</td>
                  <td className={`table-cell text-right ${totals.profit < 0 ? "text-ky-red" : ""}`}>{formatRupiah(totals.profit)}</td>
                  <td className="table-cell text-right text-xs text-ky-muted">{percent(totals.profit, totals.gross)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>

      <p className="text-xs text-ky-muted">
        Untung per bulan bisa minus kalau bulan itu belanja stok banyak. Untuk gambaran sebenarnya, lihat baris Total.
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-ky-brown">Per produk · bulan ini</h2>
          </div>
          {productSales.length === 0 ? (
            <p className="text-xs text-ky-muted">Belum ada penjualan bulan ini.</p>
          ) : (
            <div className="flex flex-col divide-y divide-ky-line">
              {productSales.map((p) => (
                <div key={p.product_name} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="text-ky-brown">{p.product_name}</span>
                  <span className="whitespace-nowrap text-xs text-ky-muted">
                    {p.qty} × · <b className="text-ky-brown">{formatRupiah(p.gross)}</b>
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-ky-brown">Belanja · bulan ini</h2>
            <Link href="/belanja" className="text-xs font-semibold text-ky-orange hover:underline">
              Catat belanja →
            </Link>
          </div>
          {expenseByCategory.length === 0 ? (
            <p className="text-xs text-ky-muted">Belum ada belanja bulan ini.</p>
          ) : (
            <div className="flex flex-col divide-y divide-ky-line">
              {expenseByCategory.map((c) => (
                <div key={c.name} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="text-ky-brown">{c.name}</span>
                  <span className="font-semibold">{formatRupiah(c.amount)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 pt-2 text-sm font-bold">
                <span>Total belanja</span>
                <span>{formatRupiah(expenses.reduce((a, e) => a + e.amount, 0))}</span>
              </div>
            </div>
          )}
        </Card>
      </div>

      <p className="text-xs text-ky-muted">Laporan dihitung per tanggal Asia/Jakarta. Periode: sejak {formatDate(range.start)}.</p>
    </>
  );
}
