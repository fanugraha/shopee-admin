import { z } from "zod";

export const orderItemSchema = z.object({
  product_id: z.string().uuid().nullable().optional(),
  product_name: z.string().min(1, "Nama produk wajib diisi"),
  qty: z.coerce.number().int().min(1, "Jumlah minimal 1"),
  unit_price: z.coerce.number().int().min(0, "Harga tidak boleh negatif"),
});

export const orderSchema = z.object({
  ordered_at: z.string().min(1, "Tanggal & jam wajib diisi"),
  shopee_order_no: z.string().trim().optional().nullable(),
  customer_name: z.string().trim().min(1, "Nama customer wajib diisi"),
  tracking_no: z.string().trim().optional().nullable(),
  note: z.string().trim().optional().nullable(),
  amount_received: z.coerce.number().int().min(0).optional().nullable(),
  items: z.array(orderItemSchema).min(1, "Tambahkan minimal satu produk"),
});

export type OrderInput = z.infer<typeof orderSchema>;

export const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["belum_dikirim", "dikirim", "terantar", "batal", "retur"]),
});

export const trackingSchema = z.object({
  id: z.string().uuid(),
  tracking_no: z.string().trim().optional().nullable(),
});

export const expenseSchema = z.object({
  spent_on: z.string().min(1),
  item: z.string().trim().min(1, "Keterangan wajib diisi"),
  category_id: z.coerce.number().int().positive("Pilih kategori"),
  amount: z.coerce.number().int().positive("Jumlah harus lebih dari 0"),
  note: z.string().trim().optional().nullable(),
});

export const productSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Nama produk wajib diisi"),
  price: z.coerce.number().int().min(0),
  hpp: z.coerce.number().int().min(0).optional().nullable(),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().default(0),
});

export const settingsSchema = z.object({
  store_name: z.string().trim().min(1),
  fee_percent: z.coerce.number().min(0).max(100),
  fee_fixed: z.coerce.number().int().min(0),
  cutoff_time: z.string().regex(/^\d{2}:\d{2}$/),
  ship_on_sunday: z.boolean(),
});

export const holidaySchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  name: z.string().trim().min(1),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1),
});

export const loginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});
