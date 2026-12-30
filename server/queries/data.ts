import { createClient } from "@/lib/supabase/server";
import { jakartaDate, jakartaMonthRange } from "@/lib/dates";
import type {
  Expense,
  ExpenseCategory,
  Holiday,
  MonthlyReport,
  Order,
  OrderItem,
  OrderStatus,
  OrderWithItems,
  Product,
  ProductSales,
  Profile,
  Settings,
} from "@/lib/types";

function sum(qty: number) {
  return qty;
}

export async function getSessionProfile(): Promise<{ userId: string; profile: Profile | null } | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("id, full_name, role").eq("id", user.id).maybeSingle();
  return { userId: user.id, profile: (data as Profile | null) ?? null };
}

export async function getSettings(): Promise<Settings> {
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("*").eq("id", 1).single();
  return data as Settings;
}

export async function getProducts(): Promise<Product[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("*").order("sort_order").order("name");
  return (data as Product[]) ?? [];
}

export async function getExpenseCategories(): Promise<ExpenseCategory[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("expense_categories").select("*").order("name");
  return (data as ExpenseCategory[]) ?? [];
}

export async function getHolidays(): Promise<Holiday[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("holidays").select("*").order("day");
  return (data as Holiday[]) ?? [];
}

async function attachItems(orders: Order[]): Promise<OrderWithItems[]> {
  if (orders.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("order_items")
    .select("*")
    .in("order_id", orders.map((o) => o.id))
    .order("product_name");
  const items = (data as OrderItem[]) ?? [];
  return orders.map((o) => ({
    ...o,
    order_items: items.filter((i) => i.order_id === o.id),
  }));
}

export function itemSummary(items: { product_name: string; qty: number }[]): string {
  if (items.length === 0) return "—";
  const first = `${items[0].product_name} × ${items[0].qty}`;
  return items.length > 1 ? `${first} +${items.length - 1} lainnya` : first;
}

export async function getTodayData() {
  const supabase = await createClient();
  const today = jakartaDate();

  const { data: raw } = await supabase
    .from("v_orders")
    .select("*")
    .eq("status", "belum_dikirim")
    .order("ship_by")
    .order("ordered_at");
  const allPending = (raw as Order[]) ?? [];
  const shipList = await attachItems(
    allPending.filter((o) => o.ship_by <= today)
  );
  const upcoming = allPending.filter((o) => o.ship_by > today);

  const { data: inTransitRaw } = await supabase
    .from("v_orders")
    .select("*")
    .eq("status", "dikirim");
  const inTransit = (inTransitRaw as Order[]) ?? [];

  const counts = {
    today: shipList.length,
    late: shipList.filter((o) => o.reminder === "terlambat").length,
    tomorrow: upcoming.length,
    inTransit: inTransit.length,
  };

  const range = jakartaMonthRange();
  const { data: monthlyRaw } = await supabase
    .from("v_orders")
    .select("*")
    .gte("ordered_at", `${range.start}T00:00:00+07:00`)
    .lt("ordered_at", `${range.end}T00:00:00+07:00`);
  const monthlyOrders = (monthlyRaw as Order[]) ?? [];
  const active = monthlyOrders.filter((o) => o.status !== "batal" && o.status !== "retur");
  const revenue = active.reduce((a, o) => a + o.gross, 0);
  const net = active.reduce((a, o) => a + o.net_income, 0);

  const { data: expensesRaw } = await supabase
    .from("expenses")
    .select("amount")
    .gte("spent_on", range.start)
    .lt("spent_on", range.end);
  const expenses = ((expensesRaw as { amount: number }[]) ?? []).reduce((a, e) => a + e.amount, 0);

  const held = [...allPending, ...inTransit].reduce((a, o) => a + o.net_income, 0);

  const { data: salesRaw } = await supabase
    .from("v_product_sales")
    .select("product_name, qty, gross")
    .eq("month", range.month)
    .order("qty", { ascending: false })
    .limit(5);
  const topProducts = (salesRaw as Omit<ProductSales, "month">[]) ?? [];

  return {
    today,
    shipList,
    counts,
    summary: {
      revenue,
      net,
      expenses,
      profit: net - expenses,
      held,
      topProducts,
    },
  };
}

export interface OrderFilters {
  status?: OrderStatus | "aktif" | "semua";
  q?: string;
  page?: number;
  perPage?: number;
}

export async function listOrders(filters: OrderFilters = {}) {
  const supabase = await createClient();
  const page = Math.max(1, filters.page ?? 1);
  const perPage = filters.perPage ?? 8;
  const from = (page - 1) * perPage;
  const to = from + perPage - 1;

  let query = supabase.from("v_orders").select("*", { count: "exact" });
  if (filters.status && filters.status !== "semua") {
    if (filters.status === "aktif") query = query.in("status", ["belum_dikirim", "dikirim"]);
    else query = query.eq("status", filters.status);
  }
  if (filters.q) {
    const q = filters.q.replace(/[,%]/g, " ");
    query = query.or(`customer_name.ilike.%${q}%,tracking_no.ilike.%${q}%,shopee_order_no.ilike.%${q}%`);
  }
  const { data, count } = await query.order("ordered_at", { ascending: false }).range(from, to);
  const orders = await attachItems((data as Order[]) ?? []);

  const { data: countsRaw } = await supabase.from("v_orders").select("status");
  const allStatuses = ((countsRaw as { status: OrderStatus }[]) ?? []).map((r) => r.status);
  const statusCounts: Record<string, number> = { semua: allStatuses.length };
  for (const s of ["belum_dikirim", "dikirim", "terantar", "batal", "retur"]) {
    statusCounts[s] = allStatuses.filter((x) => x === s).length;
  }
  statusCounts["batal_retur"] = (statusCounts.batal ?? 0) + (statusCounts.retur ?? 0);

  return { orders, total: count ?? 0, page, perPage, statusCounts };
}

export async function getOrder(id: string): Promise<OrderWithItems | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("v_orders").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const [withItems] = await attachItems([data as Order]);
  return withItems ?? null;
}

export async function getOrderLogs(orderId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("order_status_logs")
    .select("id, from_status, to_status, changed_at, changed_by")
    .eq("order_id", orderId)
    .order("changed_at", { ascending: false });
  return (data as { id: number; from_status: OrderStatus | null; to_status: OrderStatus; changed_at: string; changed_by: string | null }[]) ?? [];
}

export async function listExpenses(monthStart: string, monthEnd: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("expenses")
    .select("*, expense_categories(name)")
    .gte("spent_on", monthStart)
    .lt("spent_on", monthEnd)
    .order("spent_on", { ascending: false });
  return (data as (Expense & { expense_categories: { name: string } | null })[]) ?? [];
}

export type ReportPeriod = "bulan" | "3bulan" | "tahun";

export async function getReport(period: ReportPeriod = "bulan") {
  const supabase = await createClient();
  const today = new Date();
  const range = jakartaMonthRange(today);

  const { data: monthlyRaw } = await supabase
    .from("v_monthly_report")
    .select("*")
    .order("month", { ascending: false });
  const allMonthly = (monthlyRaw as MonthlyReport[]) ?? [];

  const cutoffDate = new Date(`${range.start}T00:00:00+07:00`);
  if (period === "3bulan") cutoffDate.setUTCMonth(cutoffDate.getUTCMonth() - 2);
  const cutoff = `${cutoffDate.getUTCFullYear()}-${String(cutoffDate.getUTCMonth() + 1).padStart(2, "0")}-01`;

  const monthly = allMonthly.filter((m) => {
    const key = m.month.slice(0, 10);
    if (period === "tahun") return key.startsWith(range.start.slice(0, 4));
    if (period === "3bulan") return key >= cutoff;
    return key.slice(0, 7) === range.start.slice(0, 7);
  });

  const { data: salesRaw } = await supabase
    .from("v_product_sales")
    .select("*")
    .eq("month", range.month)
    .order("gross", { ascending: false });
  const productSales = (salesRaw as ProductSales[]) ?? [];

  const expenses = await listExpenses(range.start, range.end);
  const expenseByCategory = new Map<string, number>();
  for (const e of expenses) {
    const key = e.expense_categories?.name ?? "Lainnya";
    expenseByCategory.set(key, (expenseByCategory.get(key) ?? 0) + e.amount);
  }

  const { data: heldRaw } = await supabase
    .from("v_orders")
    .select("net_income")
    .in("status", ["belum_dikirim", "dikirim"]);
  const held = ((heldRaw as { net_income: number }[]) ?? []).reduce((a, r) => a + r.net_income, 0);

  const current = {
    month: range.month,
    items_sold: monthly.reduce((a, m) => a + Number(m.items_sold), 0),
    gross: monthly.reduce((a, m) => a + Number(m.gross), 0),
    net_income: monthly.reduce((a, m) => a + Number(m.net_income), 0),
    expenses: monthly.reduce((a, m) => a + Number(m.expenses), 0),
    profit: monthly.reduce((a, m) => a + Number(m.profit), 0),
  };

  return {
    range,
    monthly,
    current,
    held,
    productSales,
    expenses,
    expenseByCategory: [...expenseByCategory.entries()].map(([name, amount]) => ({ name, amount })),
  };
}

export async function listProfiles(): Promise<Profile[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name, role").order("created_at");
  return (data as Profile[]) ?? [];
}

export function orderTotal(orders: Order[]): number {
  return sum(orders.reduce((a, o) => a + o.gross, 0));
}
