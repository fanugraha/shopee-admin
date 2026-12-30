"use client";

import { useState, useTransition } from "react";
import { updateOrderStatus, updateTracking } from "@/server/actions/orders";

export function ShipActions({
  orderId,
  trackingNo,
}: {
  orderId: string;
  trackingNo: string | null;
}) {
  const [resi, setResi] = useState(trackingNo ?? "");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function ship() {
    setError(null);
    startTransition(async () => {
      let msg: string | undefined;
      if (resi.trim() && resi.trim() !== (trackingNo ?? "")) {
        const r = await updateTracking(orderId, resi.trim());
        msg = r.error;
      }
      if (!msg) {
        const r = await updateOrderStatus(orderId, "dikirim");
        msg = r.error;
      }
      if (msg) setError(msg);
    });
  }

  return (
    <div className="flex flex-col items-stretch gap-1.5 sm:flex-row sm:items-center">
      <input
        className="input h-9 w-full sm:w-44"
        placeholder="Isi resi (opsional)"
        value={resi}
        onChange={(e) => setResi(e.target.value)}
        aria-label="Nomor resi"
      />
      <button type="button" className="btn-primary btn-sm justify-center" onClick={ship} disabled={pending}>
        {pending ? "Menyimpan…" : "Sudah dikirim"}
      </button>
      {error ? <span className="text-xs text-rose-600">{error}</span> : null}
    </div>
  );
}
