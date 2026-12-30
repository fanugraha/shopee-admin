"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { createExpense, deleteExpense } from "@/server/actions/expenses";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Expense, ExpenseCategory } from "@/lib/types";

type ExpenseRow = Expense & { expense_categories: { name: string } | null };

export function ExpenseSection({
  categories,
  expenses,
  today,
}: {
  categories: ExpenseCategory[];
  expenses: ExpenseRow[];
  today: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [spentOn, setSpentOn] = useState(today);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 0);
  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const total = useMemo(() => expenses.reduce((a, e) => a + e.amount, 0), [expenses]);
  const byCategory = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of expenses) {
      const k = e.expense_categories?.name ?? "Lainnya";
      m.set(k, (m.get(k) ?? 0) + e.amount);
    }
    return [...m.entries()];
  }, [expenses]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const r = await createExpense({
        spent_on: spentOn,
        item,
        category_id: categoryId,
        amount: Number(amount),
        note: note || null,
      });
      if (r.error) setMsg({ type: "error", text: r.error });
      else {
        setMsg({ type: "ok", text: "Belanja disimpan." });
        setItem("");
        setAmount("");
        setNote("");
        router.refresh();
      }
    });
  }

  function remove(id: string) {
    setMsg(null);
    startTransition(async () => {
      const r = await deleteExpense(id);
      if (r.error) setMsg({ type: "error", text: r.error });
      else router.refresh();
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px] lg:items-start">
      <div className="flex flex-col gap-4">
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ky-line px-4 py-3">
            <h2 className="text-sm font-bold text-ky-brown">Belanja bulan ini</h2>
            <span className="text-sm font-bold text-ky-brown">{formatRupiah(total)}</span>
          </div>
          {expenses.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ky-muted">Belum ada belanja tercatat bulan ini.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse">
                <thead>
                  <tr className="border-b border-ky-line bg-ky-cream/50">
                    <th className="table-head">Tanggal</th>
                    <th className="table-head">Keterangan</th>
                    <th className="table-head">Kategori</th>
                    <th className="table-head text-right">Jumlah</th>
                    <th className="table-head" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-ky-line">
                  {expenses.map((e) => (
                    <tr key={e.id}>
                      <td className="table-cell whitespace-nowrap text-xs text-ky-muted">{formatDate(e.spent_on)}</td>
                      <td className="table-cell">
                        <div className="font-medium text-ky-brown">{e.item}</div>
                        {e.note ? <div className="text-xs text-ky-muted">{e.note}</div> : null}
                      </td>
                      <td className="table-cell text-xs text-ky-muted">{e.expense_categories?.name ?? "—"}</td>
                      <td className="table-cell whitespace-nowrap text-right font-semibold">{formatRupiah(e.amount)}</td>
                      <td className="table-cell text-right">
                        <button type="button" onClick={() => remove(e.id)} disabled={pending} className="text-ky-muted hover:text-rose-600" aria-label="Hapus belanja">
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {byCategory.length > 0 ? (
          <div className="card p-4">
            <h2 className="mb-3 text-sm font-bold text-ky-brown">Per kategori · bulan ini</h2>
            <div className="flex flex-col gap-2">
              {byCategory.map(([name, val]) => (
                <div key={name} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-ky-brown">{name}</span>
                  <span className="font-semibold">{formatRupiah(val)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <form onSubmit={submit} className="card p-4 lg:sticky lg:top-6">
        <h2 className="mb-3 text-sm font-bold text-ky-brown">Catat belanja</h2>
        <div className="flex flex-col gap-3">
          <div>
            <label className="label" htmlFor="spent_on">Tanggal</label>
            <input id="spent_on" type="date" className="input" value={spentOn} onChange={(e) => setSpentOn(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="category">Kategori</label>
            <select id="category" className="input" value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="item">Keterangan</label>
            <input id="item" className="input" placeholder="mis. Tepung 10 kg" value={item} onChange={(e) => setItem(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="amount">Jumlah (Rp)</label>
            <input id="amount" type="number" min={1} className="input" placeholder="40000" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="note">Catatan (opsional)</label>
            <input id="note" className="input" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          {msg ? (
            <p className={`rounded-xl px-3 py-2 text-xs ${msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
              {msg.text}
            </p>
          ) : null}
          <button type="submit" className="btn-primary" disabled={pending}>
            <Plus size={16} /> {pending ? "Menyimpan…" : "Simpan belanja"}
          </button>
        </div>
      </form>
    </div>
  );
}
