export const JAKARTA_TZ = "Asia/Jakarta";

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: JAKARTA_TZ,
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: JAKARTA_TZ,
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const longDateFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: JAKARTA_TZ,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const timeFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: JAKARTA_TZ,
  hour: "2-digit",
  minute: "2-digit",
});

const monthFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: JAKARTA_TZ,
  month: "long",
  year: "numeric",
});

export function formatDate(value: string | Date, opts?: { withYear?: boolean }): string {
  const d = new Date(value);
  if (opts?.withYear === false) {
    return new Intl.DateTimeFormat("id-ID", { timeZone: JAKARTA_TZ, day: "numeric", month: "short" }).format(d);
  }
  return dateFmt.format(d);
}

export function formatDateTime(value: string | Date): string {
  return dateTimeFmt.format(new Date(value));
}

export function formatLongDate(value: string | Date): string {
  return longDateFmt.format(new Date(value));
}

export function formatTime(value: string | Date): string {
  return timeFmt.format(new Date(value));
}

export function formatMonth(value: string | Date): string {
  const d = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00+07:00`)
    : new Date(value);
  return monthFmt.format(d);
}

export function jakartaDate(d: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function jakartaMonthRange(d: Date = new Date()): { start: string; end: string; month: string } {
  const today = jakartaDate(d);
  const [y, m] = today.split("-").map(Number);
  const start = `${y}-${String(m).padStart(2, "0")}-01`;
  const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  return { start, end: nextMonth, month: `${y}-${String(m).padStart(2, "0")}-01` };
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00+07:00`);
  d.setUTCDate(d.getUTCDate() + days);
  return jakartaDate(d);
}

export function shipByLabel(shipBy: string, today: string, status: string): string {
  if (status !== "belum_dikirim") return formatDate(shipBy);
  if (shipBy < today) return "Terlambat";
  if (shipBy === today) return "Hari ini";
  return `Besok, ${formatDate(shipBy, { withYear: false })}`;
}

export interface ShipByOptions {
  cutoffTime: string;
  shipOnSunday: boolean;
  holidays?: string[];
}

export function computeShipBy(orderedAtIso: string, opts: ShipByOptions): string {
  const d = new Date(orderedAtIso);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const hour = get("hour") === "24" ? "00" : get("hour");
  const localTime = `${hour}:${get("minute")}`;
  let shipBy = `${get("year")}-${get("month")}-${get("day")}`;
  const [ch, cm] = opts.cutoffTime.slice(0, 5).split(":").map(Number);
  const [h, m] = localTime.split(":").map(Number);
  if (h * 60 + m >= ch * 60 + cm) shipBy = addDays(shipBy, 1);
  const holidays = new Set(opts.holidays ?? []);
  while (true) {
    const dow = new Date(`${shipBy}T12:00:00+07:00`).getUTCDay();
    if (holidays.has(shipBy) || (dow === 0 && !opts.shipOnSunday)) {
      shipBy = addDays(shipBy, 1);
    } else break;
  }
  return shipBy;
}
