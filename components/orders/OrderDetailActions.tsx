"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteOrder, updateOrderStatus, updateTracking } from "@/server/actions/orders";
import { STATUS_LABELS, type OrderStatus } from "@/lib/types";

const STATUSES: OrderStatus[] = ["belum_dikirim", "dikirim", "terantar", "batal", "retur"];

export function OrderDetailActions({
  orderId,
  status,
  trackingNo,
  isOwner,
}: {
  orderId: string;
  status: OrderStatus;
  trackingNo: string | null;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [resi, setResi] = useState(trackingNo ?? "");
  const [current, setCurrent] = useState<OrderStatus>(status);
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  function changeStatus(next: OrderStatus) {
    setMsg(null);
    setCurrent(next);
    startTransition(async () => {
      const r = await updateOrderStatus(orderId, next);
      if (r.error) {
        setCurrent(status);
        setMsg({ type: "error", text: r.error });
      } else {
        setMsg({ type: "ok", text: `Status diubah ke ${STATUS_LABELS[next]}.` });
        router.refresh();
      }
    });
  }

  function saveTracking() {
    setMsg(null);
    startTransition(async () => {
      const r = await updateTracking(orderId, resi);
      if (r.error) setMsg({ type: "error", text: r.error });
      else {
        setMsg({ type: "ok", text: "Nomor resi disimpan." });
        router.refresh();
      }
    });
  }

  function remove() {
    if (!window.confirm("Hapus pesanan ini beserta produknya?")) return;
    setMsg(null);
    startTransition(async () => {
      const r = await deleteOrder(orderId);
      if (r.error) setMsg({ type: "error", text: r.error });
      else router.push("/pesanan");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <span className="label">Status pesanan</span>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              disabled={pending}
              onClick={() => changeStatus(s)}
              className={`chip border px-3 py-1.5 ${
                current === s
                  ? "border-ky-orange bg-ky-orange text-white"
                  : "border-ky-line bg-white text-ky-brown hover:bg-ky-cream"
              }`}
            >
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="resi">No. resi</label>
        <div className="flex gap-2">
          <input id="resi" className="input" value={resi} onChange={(e) => setResi(e.target.value)} placeholder="SPXID..." />
          <button type="button" className="btn-secondary" disabled={pending} onClick={saveTracking}>
            Simpan resi
          </button>
        </div>
      </div>

      {msg ? (
        <p className={`rounded-xl px-3 py-2 text-xs ${msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
          {msg.text}
        </p>
      ) : null}

      {isOwner ? (
        <button type="button" className="btn-ghost btn-sm w-fit text-rose-600 hover:bg-rose-50" disabled={pending} onClick={remove}>
          <Trash2 size={14} /> Hapus pesanan
        </button>
      ) : null}
    </div>
  );
}
