import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Card, PageHeader, StatusChip } from "@/components/ui";
import { OrderDetailActions } from "@/components/orders/OrderDetailActions";
import { getOrder, getOrderLogs, getSessionProfile } from "@/server/queries/data";
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format";
import { STATUS_LABELS } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [order, logs, session] = await Promise.all([getOrder(id), getOrderLogs(id), getSessionProfile()]);
  if (!order) notFound();
  const isOwner = session?.profile?.role === "pemilik";

  return (
    <>
      <Link href="/pesanan" className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-ky-muted hover:text-ky-brown">
        <ChevronLeft size={15} /> Semua pesanan
      </Link>

      <PageHeader
        title={order.customer_name}
        subtitle={`Masuk ${formatDateTime(order.ordered_at)} · ${order.shopee_order_no ?? "Tanpa no. pesanan"}`}
        actions={<StatusChip status={order.status} />}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <h2 className="mb-3 text-sm font-bold text-ky-brown">Produk</h2>
            <div className="flex flex-col divide-y divide-ky-line">
              {order.order_items.map((i) => (
                <div key={i.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div>
                    <div className="font-semibold text-ky-brown">{i.product_name}</div>
                    <div className="text-xs text-ky-muted">
                      {i.qty} × {formatRupiah(i.unit_price)}
                    </div>
                  </div>
                  <div className="font-semibold">{formatRupiah(i.line_total)}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-col gap-1.5 border-t border-ky-line pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-ky-muted">Total harga Shopee</span>
                <span className="font-semibold">{formatRupiah(order.gross)}</span>
              </div>
              <div className="flex justify-between text-xs text-ky-muted">
                <span>
                  Potongan {Number(order.fee_percent)}% + {formatRupiah(order.fee_fixed)}
                </span>
                <span>−{formatRupiah(order.gross - (order.amount_received ?? order.net_income))}</span>
              </div>
              {order.amount_received !== null ? (
                <div className="flex justify-between text-xs text-ky-muted">
                  <span>Uang diterima (diisi manual)</span>
                  <span>{formatRupiah(order.amount_received)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-base font-bold">
                <span>Pendapatan bersih</span>
                <span className="text-ky-green">{formatRupiah(order.net_income)}</span>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="mb-3 text-sm font-bold text-ky-brown">Riwayat status</h2>
            {logs.length === 0 ? (
              <p className="text-xs text-ky-muted">Belum ada perubahan status.</p>
            ) : (
              <ol className="flex flex-col gap-2 text-sm">
                {logs.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ky-cream/60 px-3 py-2">
                    <span>
                      {l.from_status ? `${STATUS_LABELS[l.from_status]} → ` : ""}
                      <b>{STATUS_LABELS[l.to_status]}</b>
                    </span>
                    <span className="text-xs text-ky-muted">{formatDateTime(l.changed_at)}</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <h2 className="mb-3 text-sm font-bold text-ky-brown">Ubah pesanan</h2>
            <OrderDetailActions
              orderId={order.id}
              status={order.status}
              trackingNo={order.tracking_no}
              isOwner={isOwner}
            />
          </Card>

          <Card className="p-4 text-sm">
            <h2 className="mb-3 text-sm font-bold text-ky-brown">Info</h2>
            <dl className="flex flex-col gap-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-ky-muted">Kirim paling lambat</dt>
                <dd className="font-semibold">{formatDate(order.ship_by)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ky-muted">No. resi</dt>
                <dd className="font-mono">{order.tracking_no ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ky-muted">Dikirim</dt>
                <dd>{order.shipped_at ? formatDateTime(order.shipped_at) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ky-muted">Diterima</dt>
                <dd>{order.delivered_at ? formatDateTime(order.delivered_at) : "—"}</dd>
              </div>
              {order.note ? (
                <div className="rounded-xl bg-ky-cream px-3 py-2">
                  <div className="text-ky-muted">Catatan packing</div>
                  <div className="mt-0.5 font-medium text-ky-brown">{order.note}</div>
                </div>
              ) : null}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
