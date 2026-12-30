"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { saveProduct, deleteProduct } from "@/server/actions/settings";
import { formatRupiah } from "@/lib/format";
import type { Product } from "@/lib/types";

const EMPTY = { id: undefined as string | undefined, name: "", price: 0, hpp: null as number | null, is_active: true, sort_order: 0 };

export function ProductManager({ products }: { products: Product[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  function edit(p: Product) {
    setForm({ id: p.id, name: p.name, price: p.price, hpp: p.hpp, is_active: p.is_active, sort_order: p.sort_order });
    setMsg(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const r = await saveProduct(form);
      if (r.error) setMsg({ type: "error", text: r.error });
      else {
        setMsg({ type: "ok", text: form.id ? "Produk diperbarui." : "Produk ditambahkan." });
        setForm(EMPTY);
        router.refresh();
      }
    });
  }

  function toggleActive(p: Product) {
    startTransition(async () => {
      const r = await saveProduct({ ...p, is_active: !p.is_active });
      if (r.error) setMsg({ type: "error", text: r.error });
      else router.refresh();
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px] lg:items-start">
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse">
            <thead>
              <tr className="border-b border-ky-line bg-ky-cream/50">
                <th className="table-head">Produk</th>
                <th className="table-head text-right">Harga jual</th>
                <th className="table-head text-right">HPP</th>
                <th className="table-head text-center">Urutan</th>
                <th className="table-head text-center">Aktif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ky-line">
              {products.map((p) => (
                <tr key={p.id} className="cursor-pointer hover:bg-ky-cream/40" onClick={() => edit(p)}>
                  <td className="table-cell font-medium text-ky-brown">{p.name}</td>
                  <td className="table-cell text-right">{formatRupiah(p.price)}</td>
                  <td className="table-cell text-right text-ky-muted">{p.hpp !== null ? formatRupiah(p.hpp) : "—"}</td>
                  <td className="table-cell text-center text-xs text-ky-muted">{p.sort_order}</td>
                  <td className="table-cell text-center" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => toggleActive(p)}
                      disabled={pending}
                      className={`chip ${p.is_active ? "bg-emerald-100 text-emerald-700" : "bg-ky-line text-ky-muted"}`}
                    >
                      {p.is_active ? "Aktif" : "Nonaktif"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <form onSubmit={submit} className="card flex flex-col gap-3 p-4 lg:sticky lg:top-6">
        <h2 className="text-sm font-bold text-ky-brown">{form.id ? "Ubah produk" : "Tambah produk"}</h2>
        <div>
          <label className="label" htmlFor="p_name">Nama produk</label>
          <input id="p_name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label" htmlFor="p_price">Harga jual (Rp)</label>
            <input id="p_price" type="number" min={0} className="input" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} required />
          </div>
          <div>
            <label className="label" htmlFor="p_hpp">HPP (opsional)</label>
            <input id="p_hpp" type="number" min={0} className="input" value={form.hpp ?? ""} onChange={(e) => setForm({ ...form, hpp: e.target.value === "" ? null : Number(e.target.value) })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label" htmlFor="p_sort">Urutan tampil</label>
            <input id="p_sort" type="number" className="input" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
          </div>
          <label className="flex items-center gap-2 self-end rounded-xl border border-ky-line px-3 py-2.5 text-sm">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="h-4 w-4 accent-ky-orange" />
            Aktif
          </label>
        </div>
        {msg ? (
          <p className={`rounded-xl px-3 py-2 text-xs ${msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{msg.text}</p>
        ) : null}
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1" disabled={pending}>
            {form.id ? "Simpan perubahan" : <><Plus size={15} /> Tambah produk</>}
          </button>
          {form.id ? (
            <button type="button" className="btn-secondary" onClick={() => setForm(EMPTY)} disabled={pending}>Batal</button>
          ) : null}
        </div>
        {form.id ? (
          <button
            type="button"
            className="text-xs text-rose-600 hover:underline"
            disabled={pending}
            onClick={() => {
              if (!form.id) return;
              startTransition(async () => {
                const r = await deleteProduct(form.id!);
                if (r.error) setMsg({ type: "error", text: r.error });
                else {
                  setForm(EMPTY);
                  router.refresh();
                }
              });
            }}
          >
            Nonaktifkan produk
          </button>
        ) : null}
      </form>
    </div>
  );
}
