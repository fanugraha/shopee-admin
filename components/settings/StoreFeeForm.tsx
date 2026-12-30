"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeLogo, updateSettings, uploadLogo } from "@/server/actions/settings";
import { useRef } from "react";

export function StoreFeeForm({
  storeName,
  feePercent,
  feeFixed,
  logoUrl,
}: {
  storeName: string;
  feePercent: number;
  feeFixed: number;
  logoUrl: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(storeName);
  const [pct, setPct] = useState(String(feePercent));
  const [fixed, setFixed] = useState(String(feeFixed));
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [logoMsg, setLogoMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleLogoUpload(e: React.FormEvent) {
    e.preventDefault();
    setLogoMsg(null);
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setLogoMsg({ type: "error", text: "Pilih file gambar logo dulu." });
      return;
    }
    const fd = new FormData();
    fd.set("logo", file);
    startTransition(async () => {
      const r = await uploadLogo(fd);
      if (r.error) setLogoMsg({ type: "error", text: r.error });
      else {
        setLogoMsg({ type: "ok", text: "Logo disimpan." });
        router.refresh();
      }
    });
  }

  function hapusLogo() {
    setLogoMsg(null);
    startTransition(async () => {
      const r = await removeLogo();
      if (r.error) setLogoMsg({ type: "error", text: r.error });
      else router.refresh();
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const r = await updateSettings({
        store_name: name,
        fee_percent: Number(pct),
        fee_fixed: Number(fixed),
      });
      if (r.error) setMsg({ type: "error", text: r.error });
      else {
        setMsg({ type: "ok", text: "Pengaturan disimpan. Pesanan lama tidak berubah." });
        router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
    <form onSubmit={submit} className="card flex flex-col gap-3 p-4">
      <h2 className="text-sm font-bold text-ky-brown">Toko & potongan Shopee</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="store_name">Nama toko</label>
          <input id="store_name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="fee_percent">Potongan (%)</label>
          <input id="fee_percent" type="number" step="0.01" min={0} max={100} className="input" value={pct} onChange={(e) => setPct(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="fee_fixed">Biaya tetap per pesanan (Rp)</label>
          <input id="fee_fixed" type="number" min={0} className="input" value={fixed} onChange={(e) => setFixed(e.target.value)} required />
        </div>
      </div>
      <p className="text-xs text-ky-muted">
        Contoh: total Rp66.700 → potongan 23% + Rp1.250 = Rp16.591, pendapatan bersih Rp50.109. Pesanan lama memakai angka saat pesanan dibuat.
      </p>
      {msg ? (
        <p className={`rounded-xl px-3 py-2 text-xs ${msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{msg.text}</p>
      ) : null}
      <button type="submit" className="btn-primary w-fit" disabled={pending}>
        {pending ? "Menyimpan…" : "Simpan pengaturan"}
      </button>
    </form>

    <div className="card flex flex-col gap-3 p-4">
      <h2 className="text-sm font-bold text-ky-brown">Logo toko</h2>
      <div className="flex items-center gap-4">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="Logo toko" className="h-16 w-16 rounded-xl border border-ky-line bg-ky-cream object-cover" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-ky-yellow text-sm font-extrabold text-ky-brown">KY</span>
        )}
        <p className="text-xs text-ky-muted">PNG, JPG, WEBP, atau SVG. Maksimal 2 MB. Logo tampil di menu samping.</p>
      </div>
      <form onSubmit={handleLogoUpload} className="flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="text-xs" />
        <button type="submit" className="btn-secondary" disabled={pending}>Unggah logo</button>
        {logoUrl ? (
          <button type="button" className="btn-ghost btn-sm text-rose-600" onClick={hapusLogo} disabled={pending}>Hapus logo</button>
        ) : null}
      </form>
      {logoMsg ? (
        <p className={`rounded-xl px-3 py-2 text-xs ${logoMsg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{logoMsg.text}</p>
      ) : null}
    </div>
    </div>
  );
}
