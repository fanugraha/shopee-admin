import type { OrderStatus, Reminder } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/types";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ky-brown lg:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-ky-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="no-print flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function KpiCard({
  label,
  value,
  hint,
  accent = "cream",
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: "cream" | "yellow" | "orange" | "green" | "white";
}) {
  const bg = {
    cream: "bg-ky-cream",
    yellow: "bg-ky-yellow/25",
    orange: "bg-ky-orange/10",
    green: "bg-emerald-50",
    white: "bg-white",
  }[accent];
  return (
    <div className={`rounded-2xl border border-ky-line p-4 ${bg}`}>
      <div className="text-xs font-semibold text-ky-muted">{label}</div>
      <div className="mt-1 text-xl font-bold tracking-tight text-ky-brown lg:text-2xl">{value}</div>
      {hint ? <div className="mt-1 text-xs text-ky-muted">{hint}</div> : null}
    </div>
  );
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  belum_dikirim: "bg-amber-100 text-amber-800",
  dikirim: "bg-blue-100 text-blue-700",
  terantar: "bg-emerald-100 text-emerald-700",
  batal: "bg-rose-100 text-rose-700",
  retur: "bg-purple-100 text-purple-700",
};

export function StatusChip({ status }: { status: OrderStatus }) {
  return <span className={`chip ${STATUS_STYLE[status]}`}>{STATUS_LABELS[status]}</span>;
}

export function ReminderChip({ reminder }: { reminder: Reminder }) {
  if (!reminder) return null;
  const map = {
    terlambat: { label: "Terlambat", cls: "bg-rose-100 text-rose-700" },
    kirim_hari_ini: { label: "Kirim hari ini", cls: "bg-ky-yellow text-ky-brown" },
    kirim_besok: { label: "Besok", cls: "bg-ky-cream text-ky-brown" },
  } as const;
  const s = map[reminder];
  return <span className={`chip ${s.cls}`}>{s.label}</span>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-ky-line bg-white/60 px-6 py-12 text-center">
      <div className="text-sm font-semibold text-ky-brown">{title}</div>
      {description ? <div className="max-w-sm text-xs text-ky-muted">{description}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
