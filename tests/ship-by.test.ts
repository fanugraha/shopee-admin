import { describe, expect, it } from "vitest";
import { computeShipBy } from "../lib/dates";

const base = { cutoffTime: "14:00", shipOnSunday: true, holidays: [] as string[] };

describe("batas kirim (logika sama dengan compute_ship_by di database)", () => {
  it("13.59 masuk → dikirim hari itu", () => {
    expect(computeShipBy("2026-12-31T13:59:00+07:00", base)).toBe("2026-12-31");
  });

  it("14.00 masuk → dikirim besok", () => {
    expect(computeShipBy("2026-12-31T14:00:00+07:00", base)).toBe("2027-01-01");
  });

  it("Sabtu sore → Minggu kalau kirim hari Minggu", () => {
    // 2026-12-26 Sabtu 15.00
    expect(computeShipBy("2026-12-26T15:00:00+07:00", base)).toBe("2026-12-27");
  });

  it("Sabtu sore → Senin kalau kirim hari Minggu mati", () => {
    expect(computeShipBy("2026-12-26T15:00:00+07:00", { ...base, shipOnSunday: false })).toBe("2026-12-28");
  });

  it("tanggal libur dilewati", () => {
    // masuk 31 Des 13.00, 31 Des libur → 1 Jan
    expect(computeShipBy("2026-12-31T13:00:00+07:00", { ...base, holidays: ["2026-12-31"] })).toBe("2027-01-01");
    // masuk 31 Des 15.00 (jadwal 1 Jan) dan 1 Jan libur → 2 Jan
    expect(computeShipBy("2026-12-31T15:00:00+07:00", { ...base, holidays: ["2027-01-01"] })).toBe("2027-01-02");
  });
});
