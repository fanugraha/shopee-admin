"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { addCategory, deleteCategory } from "@/server/actions/settings";
import type { ExpenseCategory } from "@/lib/types";

export function CategoryManager({ categories }: { categories: ExpenseCategory[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const r = await addCategory({ name });
      if (r.error) setMsg({ type: "error", text: r.error });
      else {
        setName("");
        router.refresh();
      }
    });
  }

  return (
    <div className="card max-w-xl p-4">
      <h2 className="mb-3 text-sm font-bold text-ky-brown">Kategori belanja</h2>
      <form onSubmit={add} className="mb-3 flex gap-2">
        <input className="input" placeholder="Nama kategori baru" value={name} onChange={(e) => setName(e.target.value)} required />
        <button type="submit" className="btn-secondary" disabled={pending}><Plus size={14} /> Tambah</button>
      </form>
      {msg ? (
        <p className={`mb-3 rounded-xl px-3 py-2 text-xs ${msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{msg.text}</p>
      ) : null}
      <ul className="flex flex-col divide-y divide-ky-line">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2 py-2 text-sm">
            <span>{c.name}</span>
            <button
              type="button"
              disabled={pending}
              className="text-ky-muted hover:text-rose-600"
              aria-label="Hapus kategori"
              onClick={() =>
                startTransition(async () => {
                  const r = await deleteCategory(c.id);
                  if (r.error) setMsg({ type: "error", text: r.error });
                  else router.refresh();
                })
              }
            >
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
