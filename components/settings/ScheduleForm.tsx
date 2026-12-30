"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Plus } from "lucide-react";
import { addHoliday, removeHoliday, updateSettings } from "@/server/actions/settings";
import { formatDate } from "@/lib/format";
import type { Holiday } from "@/lib/types";

export function ScheduleForm({
  cutoffTime,
  shipOnSunday,
  feePercent,
  feeFixed,
  storeName,
  holidays,
}: {
  cutoffTime: string;
  shipOnSunday: boolean;
  feePercent: number;
  feeFixed: number;
  storeName: string;
  holidays: Holiday[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [cutoff, setCutoff] = useState(cutoffTime.slice(0, 5));
  const [sunday, setSunday] = useState(shipOnSunday);
  const [day, setDay] = useState("");
  const [holidayName, setHolidayName] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  function saveSchedule(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const r = await updateSettings({
        store_name: storeName,
        fee_percent: feePercent,
        fee_fixed: feeFixed,
        cutoff_time: cutoff,
        ship_on_sunday: sunday,
      });
      if (r.error) setMsg({ type: "error", text: r.error });
      else {
        setMsg({ type: "ok", text: "Jadwal kirim disimpan." });
        router.refresh();
      }
    });
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const r = await addHoliday({ day, name: holidayName });
      if (r.error) setMsg({ type: "error", text: r.error });
      else {
        setDay("");
        setHolidayName("");
        router.refresh();
      }
    });
  }

  function remove(d: string) {
    startTransition(async () => {
      const r = await removeHoliday(d);
      if (r.error) setMsg({ type: "error", text: r.error });
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={saveSchedule} className="card flex flex-col gap-3 p-4">
        <h2 className="text-sm font-bold text-ky-brown">Jadwal kirim</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="cutoff">Jam batas kirim</label>
            <input id="cutoff" type="time" className="input" value={cutoff} onChange={(e) => setCutoff(e.target.value)} required />
          </div>
          <label className="flex items-center gap-3 self-end rounded-xl border border-ky-line px-3 py-2.5 text-sm">
            <input type="checkbox" checked={sunday} onChange={(e) => setSunday(e.target.checked)} className="h-4 w-4 accent-ky-orange" />
            Kirim hari Minggu
          </label>
        </div>
        <p className="text-xs text-ky-muted">
          Pesanan masuk sebelum jam batas dikirim di hari yang sama; jam batas ke atas dikirim hari berikutnya. Hari libur dan Minggu (jika mati) dilewati.
        </p>
        <button type="submit" className="btn-primary w-fit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan jadwal"}</button>
        {msg ? (
          <p className={`rounded-xl px-3 py-2 text-xs ${msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{msg.text}</p>
        ) : null}
      </form>

      <div className="card p-4">
        <h2 className="mb-3 text-sm font-bold text-ky-brown">Tanggal libur</h2>
        <form onSubmit={add} className="mb-3 flex flex-wrap items-end gap-2">
          <div>
            <label className="label" htmlFor="libur_day">Tanggal</label>
            <input id="libur_day" type="date" className="input w-44" value={day} onChange={(e) => setDay(e.target.value)} required />
          </div>
          <div className="min-w-40 flex-1">
            <label className="label" htmlFor="libur_name">Keterangan</label>
            <input id="libur_name" className="input" placeholder="mis. Libur Lebaran" value={holidayName} onChange={(e) => setHolidayName(e.target.value)} required />
          </div>
          <button type="submit" className="btn-secondary" disabled={pending}><Plus size={14} /> Tambah</button>
        </form>
        {holidays.length === 0 ? (
          <p className="text-xs text-ky-muted">Belum ada tanggal libur.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-ky-line">
            {holidays.map((h) => (
              <li key={h.day} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span>
                  <b>{formatDate(h.day)}</b> · <span className="text-ky-muted">{h.name}</span>
                </span>
                <button type="button" onClick={() => remove(h.day)} disabled={pending} className="text-ky-muted hover:text-rose-600" aria-label="Hapus libur">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
