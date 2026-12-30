import { describe, expect, it } from "vitest";
import { formatRupiah, hitungPendapatan, hitungPotongan } from "../lib/money";

describe("potongan Shopee", () => {
  it("contoh ARSITEKTUR: Rp66.700 → potongan Rp16.591, bersih Rp50.109", () => {
    expect(hitungPotongan(66700, 23, 1250)).toBe(16591);
    expect(hitungPendapatan(66700, 23, 1250)).toBe(50109);
  });

  it("uang diterima menimpa hitungan", () => {
    expect(hitungPendapatan(66700, 23, 1250, 48000)).toBe(48000);
  });

  it("tanpa produk (gross 0) → 0", () => {
    expect(hitungPendapatan(0, 23, 1250)).toBe(0);
  });

  it("format rupiah", () => {
    expect(formatRupiah(50109)).toBe("Rp50.109");
    expect(formatRupiah(-50800)).toBe("−Rp50.800");
  });
});
