"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { formatRupiah, hitungPotongan, hitungPendapatan } from "@/lib/money";
import { createOrderAndRedirect } from "@/server/actions/orders";
import type { Product } from "@/lib/types";

interface ItemRow {
  key: number;
  product_id: string | null;
  product_name: string;
  qty: number;
  unit_price: number;
}

function nowJakarta(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour") === "24" ? "00" : g("hour")}:${g("minute")}`;
}

function isAfterCutoff(orderedAt: string, cutoff: string): boolean {
  const [, timePart] = orderedAt.split("T");
  const [h, m] = (timePart ?? "00:00").split(":").map(Number);
  const [ch, cm] = cutoff.split(":").map(Number);
  return h * 60 + m >= ch * 60 + cm;
}

function scheduleLabel(orderedAt: string, cutoff: string, shipSunday: boolean): string {
  if (!orderedAt) return "—";
  const [datePart, timePart] = orderedAt.split("T");
  const [h, m] = (timePart ?? "00:00").split(":").map(Number);
  const [ch, cm] = cutoff.split(":").map(Number);
  const after = h * 60 + m >= ch * 60 + cm;
  const d = new Date(`${datePart}T00:00:00+07:00`);
  if (after) d.setUTCDate(d.getUTCDate() + 1);
  while (d.getUTCDay() === 0 && !shipSunday) d.setUTCDate(d.getUTCDate() + 1);
  const label = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(d);
  return `${after ? "Besok" : "Hari ini"} · ${label}`;
}

export function OrderForm({
  products,
  feePercent,
  feeFixed,
  cutoffTime,
  shipOnSunday,
}: {
  products: Product[];
  feePercent: number;
  feeFixed: number;
  cutoffTime: string;
  shipOnSunday: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const initialNow = nowJakarta();
  const [orderDate, setOrderDate] = useState(initialNow.slice(0, 10));
  const [orderTime, setOrderTime] = useState(initialNow.slice(11, 16));
  const orderedAt = `${orderDate}T${orderTime}`;
  const [shopeeNo, setShopeeNo] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [trackingNo, setTrackingNo] = useState("");
  const [note, setNote] = useState("");
  const [amountReceived, setAmountReceived] = useState("");
  const firstProduct = products[0];
  const [items, setItems] = useState<ItemRow[]>(() => [
    firstProduct
      ? {
          key: 1,
          product_id: firstProduct.id,
          product_name: firstProduct.name,
          qty: 1,
          unit_price: firstProduct.price,
        }
      : { key: 1, product_id: null, product_name: "", qty: 1, unit_price: 0 },
  ]);
  const [nextKey, setNextKey] = useState(2);

  const gross = useMemo(() => items.reduce((a, i) => a + i.qty * i.unit_price, 0), [items]);
  const deduction = hitungPotongan(gross, feePercent, feeFixed);
  const received = amountReceived ? Number(amountReceived) : null;
  const net = gross === 0 ? 0 : hitungPendapatan(gross, feePercent, feeFixed, Number.isFinite(received) ? received : null);

  function updateItem(key: number, patch: Partial<ItemRow>) {
    setItems((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function pickProduct(key: number, productId: string) {
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    updateItem(key, { product_id: p.id, product_name: p.name, unit_price: p.price });
  }

  function addRow() {
    setItems((rows) => [
      ...rows,
      {
        key: nextKey,
        product_id: firstProduct?.id ?? null,
        product_name: firstProduct?.name ?? "",
        qty: 1,
        unit_price: firstProduct?.price ?? 0,
      },
    ]);
    setNextKey((k) => k + 1);
  }

  function removeRow(key: number) {
    setItems((rows) => (rows.length > 1 ? rows.filter((r) => r.key !== key) : rows));
  }

  function submit(addAnother: boolean) {
    setError(null);
    if (!customerName.trim()) {
      setError("Nama customer wajib diisi.");
      return;
    }
    if (items.some((i) => !i.product_name || i.qty < 1 || i.unit_price < 0)) {
      setError("Lengkapi produk, jumlah, dan harga.");
      return;
    }
    const payload = {
      ordered_at: new Date(`${orderedAt}:00+07:00`).toISOString(),
      shopee_order_no: shopeeNo.trim() || null,
      customer_name: customerName.trim(),
      tracking_no: trackingNo.trim() || null,
      note: note.trim() || null,
      amount_received: received !== null && Number.isFinite(received) ? received : null,
      items: items.map((i) => ({
        product_id: i.product_id,
        product_name: i.product_name,
        qty: Number(i.qty),
        unit_price: Number(i.unit_price),
      })),
    };
    startTransition(async () => {
      const res = await createOrderAndRedirect(payload, addAnother);
      if (res?.error) setError(res.error);
      else if (addAnother) router.refresh();
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px] lg:items-start">
      <div className="flex flex-col gap-4">
        <section className="card p-4">
          <h2 className="mb-3 text-sm font-bold text-ky-brown">Waktu pesanan masuk</h2>
          <div className="grid gap-3 sm:grid-cols-[1fr_140px_1fr]">
            <div>
              <label className="label" htmlFor="order_date">Tanggal</label>
              <input
                id="order_date"
                type="date"
                className="input"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="order_time">Jam</label>
              <input
                id="order_time"
                type="time"
                className="input"
                value={orderTime}
                onChange={(e) => setOrderTime(e.target.value)}
                required
              />
            </div>
            <div className="rounded-xl bg-ky-cream px-3 py-2 text-xs sm:self-end">
              <div className="font-semibold text-ky-brown">Jadwal kirim</div>
              <div className="text-ky-muted">{scheduleLabel(orderedAt, cutoffTime, shipOnSunday)}</div>
            </div>
          </div>
          <p className="mt-2 text-xs text-ky-muted">
            {isAfterCutoff(orderedAt, cutoffTime)
              ? `Masuk jam ${cutoffTime} ke atas, jadi masuk jadwal kirim berikutnya.`
              : `Masuk sebelum jam ${cutoffTime}, jadi harus dikirim hari ini.`}
          </p>
        </section>

        <section className="card p-4">
          <h2 className="mb-3 text-sm font-bold text-ky-brown">Data pesanan</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="shopee_no">No. pesanan Shopee</label>
              <input
                id="shopee_no"
                className="input"
                placeholder="mis. 261230XXXXXX"
                value={shopeeNo}
                onChange={(e) => setShopeeNo(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="customer">Nama customer</label>
              <input
                id="customer"
                className="input"
                placeholder="Nama pembeli"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="tracking">No. resi (boleh diisi nanti)</label>
              <input
                id="tracking"
                className="input"
                placeholder="SPXID..."
                value={trackingNo}
                onChange={(e) => setTrackingNo(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="note">Catatan untuk packing</label>
              <input
                id="note"
                className="input"
                placeholder="mis. jangan dilipat"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="card p-4">
          <h2 className="mb-1 text-sm font-bold text-ky-brown">Produk</h2>
          <p className="mb-3 text-xs text-ky-muted">
            Harga terisi otomatis dari daftar harga. Ubah kalau harga di Shopee berbeda (misal ada promo).
          </p>
          <div className="flex flex-col gap-3">
            {items.map((item, idx) => (
              <div key={item.key} className="rounded-xl border border-ky-line p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-ky-muted">Produk {idx + 1}</span>
                  {items.length > 1 ? (
                    <button type="button" className="text-ky-muted hover:text-rose-600" onClick={() => removeRow(item.key)} aria-label="Hapus produk">
                      <Trash2 size={15} />
                    </button>
                  ) : null}
                </div>
                <div className="grid gap-2 sm:grid-cols-[1fr_80px_120px]">
                  <select className="input" value={item.product_id ?? ""} onChange={(e) => pickProduct(item.key, e.target.value)}>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    value={item.qty}
                    aria-label="Jumlah"
                    onChange={(e) => updateItem(item.key, { qty: Math.max(0, Number(e.target.value)) })}
                  />
                  <input
                    className="input"
                    type="number"
                    min={0}
                    value={item.unit_price}
                    aria-label="Harga Shopee"
                    onChange={(e) => updateItem(item.key, { unit_price: Math.max(0, Number(e.target.value)) })}
                  />
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="btn-secondary btn-sm mt-3" onClick={addRow}>
            <Plus size={14} /> Tambah produk
          </button>
        </section>
      </div>

      <aside className="card p-4 lg:sticky lg:top-6">
        <h2 className="mb-3 text-sm font-bold text-ky-brown">Ringkasan</h2>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-ky-muted">Total harga Shopee</dt>
            <dd className="font-semibold">{formatRupiah(gross)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ky-muted">Potongan Shopee ({feePercent}% + {formatRupiah(feeFixed)})</dt>
            <dd>−{formatRupiah(deduction)}</dd>
          </div>
          <div>
            <label className="label" htmlFor="amount_received">Uang diterima dari Shopee (opsional)</label>
            <input
              id="amount_received"
              className="input"
              type="number"
              min={0}
              placeholder="Kosongkan untuk hitung otomatis"
              value={amountReceived}
              onChange={(e) => setAmountReceived(e.target.value)}
            />
          </div>
          <div className="mt-1 flex justify-between border-t border-ky-line pt-2 text-base">
            <dt className="font-semibold text-ky-brown">Pendapatan bersih</dt>
            <dd className="font-bold text-ky-green">{formatRupiah(net)}</dd>
          </div>
        </dl>

        {error ? (
          <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </p>
        ) : null}

        <div className="mt-4 flex flex-col gap-2">
          <button type="button" className="btn-primary" disabled={pending} onClick={() => submit(false)}>
            {pending ? "Menyimpan…" : "Simpan pesanan"}
          </button>
          <button type="button" className="btn-secondary" disabled={pending} onClick={() => submit(true)}>
            Simpan & tambah lagi
          </button>
          <Link href="/pesanan" className="btn-ghost justify-center">
            Batal
          </Link>
        </div>
      </aside>
    </div>
  );
}
