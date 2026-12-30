"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { createAdmin, deleteAdmin, updateRole } from "@/server/actions/settings";
import type { Profile } from "@/lib/types";

export function AccountManager({ profiles, currentUserId }: { profiles: Profile[]; currentUserId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  function change(id: string, role: "pemilik" | "admin") {
    setMsg(null);
    startTransition(async () => {
      const r = await updateRole(id, role);
      if (r.error) setMsg({ type: "error", text: r.error });
      else router.refresh();
    });
  }

  function remove(p: Profile) {
    if (!window.confirm(`Hapus akun ${p.full_name}? Akun tidak bisa dipakai masuk lagi.`)) return;
    setMsg(null);
    startTransition(async () => {
      const r = await deleteAdmin(p.id);
      if (r.error) setMsg({ type: "error", text: r.error });
      else router.refresh();
    });
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const r = await createAdmin({ full_name: name, email, password });
      if (r.error) setMsg({ type: "error", text: r.error });
      else {
        setMsg({ type: "ok", text: "Admin ditambahkan. Minta mereka masuk dengan email & password tadi." });
        setName("");
        setEmail("");
        setPassword("");
        router.refresh();
      }
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px] lg:items-start">
      <div className="card overflow-hidden">
        <div className="border-b border-ky-line px-4 py-3">
          <h2 className="text-sm font-bold text-ky-brown">Akun admin</h2>
          <p className="text-xs text-ky-muted">Atur peran atau hapus akun yang tidak dipakai.</p>
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-ky-line bg-ky-cream/50">
              <th className="table-head">Nama</th>
              <th className="table-head">Peran</th>
              <th className="table-head" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ky-line">
            {profiles.map((p) => (
              <tr key={p.id}>
                <td className="table-cell font-medium">
                  {p.full_name}
                  {p.id === currentUserId ? <span className="ml-2 text-xs text-ky-muted">(Anda)</span> : null}
                </td>
                <td className="table-cell">
                  <select
                    className="input h-9 w-36"
                    value={p.role}
                    disabled={pending || p.id === currentUserId}
                    onChange={(e) => change(p.id, e.target.value as "pemilik" | "admin")}
                  >
                    <option value="pemilik">Pemilik</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td className="table-cell text-right">
                  {p.id === currentUserId ? null : (
                    <button
                      type="button"
                      onClick={() => remove(p)}
                      disabled={pending}
                      className="text-ky-muted hover:text-rose-600"
                      aria-label={`Hapus akun ${p.full_name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={add} className="card flex flex-col gap-3 p-4 lg:sticky lg:top-6">
        <h2 className="text-sm font-bold text-ky-brown">Tambah admin</h2>
        <div>
          <label className="label" htmlFor="acc_name">Nama lengkap</label>
          <input id="acc_name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="acc_email">Email</label>
          <input id="acc_email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="acc_password">Password awal</label>
          <input id="acc_password" type="text" minLength={6} className="input" placeholder="Minimal 6 karakter" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <p className="text-xs text-ky-muted">Akun langsung aktif. Sampaikan email & password ke admin baru (bisa diganti nanti).</p>
        {msg ? (
          <p className={`rounded-xl px-3 py-2 text-xs ${msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{msg.text}</p>
        ) : null}
        <button type="submit" className="btn-primary" disabled={pending}>
          <Plus size={15} /> {pending ? "Memproses…" : "Tambah admin"}
        </button>
      </form>
    </div>
  );
}
