export function formatRupiah(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "−" : "";
  const abs = Math.abs(rounded);
  return `${sign}Rp${abs.toLocaleString("id-ID")}`;
}

export function hitungPotongan(gross: number, feePercent: number, feeFixed: number): number {
  return Math.round((gross * feePercent) / 100) + feeFixed;
}

export function hitungPendapatan(
  gross: number,
  feePercent: number,
  feeFixed: number,
  amountReceived?: number | null
): number {
  if (amountReceived !== null && amountReceived !== undefined) return amountReceived;
  if (gross === 0) return 0;
  return gross - hitungPotongan(gross, feePercent, feeFixed);
}

export function percent(part: number, total: number): string {
  if (!total) return "0%";
  const v = Math.round((part / total) * 100);
  return `${v < 0 ? "−" : ""}${Math.abs(v)}%`;
}
