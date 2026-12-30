export type OrderStatus = "belum_dikirim" | "dikirim" | "terantar" | "batal" | "retur";
export type Reminder = "terlambat" | "kirim_hari_ini" | "kirim_besok" | null;
export type UserRole = "pemilik" | "admin";

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
}

export interface Settings {
  id: number;
  store_name: string;
  fee_percent: number;
  fee_fixed: number;
  cutoff_time: string;
  ship_on_sunday: boolean;
  logo_url: string | null;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  hpp: number | null;
  is_active: boolean;
  sort_order: number;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  qty: number;
  unit_price: number;
  line_total: number;
}

export interface Order {
  id: string;
  shopee_order_no: string | null;
  customer_name: string;
  tracking_no: string | null;
  ordered_at: string;
  ship_by: string;
  status: OrderStatus;
  fee_percent: number;
  fee_fixed: number;
  amount_received: number | null;
  note: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  note_items?: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  gross: number;
  items: number;
  net_income: number;
  reminder: Reminder;
}

export interface OrderWithItems extends Order {
  order_items: OrderItem[];
}

export interface ExpenseCategory {
  id: number;
  name: string;
}

export interface Expense {
  id: string;
  spent_on: string;
  item: string;
  category_id: number;
  amount: number;
  note: string | null;
}

export interface MonthlyReport {
  month: string;
  items_sold: number;
  gross: number;
  net_income: number;
  expenses: number;
  profit: number;
}

export interface ProductSales {
  month: string;
  product_name: string;
  qty: number;
  gross: number;
}

export interface Holiday {
  day: string;
  name: string;
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  belum_dikirim: "Belum dikirim",
  dikirim: "Dikirim",
  terantar: "Terantar",
  batal: "Batal",
  retur: "Retur",
};
