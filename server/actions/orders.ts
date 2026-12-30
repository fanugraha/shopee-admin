"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { orderSchema, statusSchema, trackingSchema } from "@/lib/schemas";
import type { OrderStatus } from "@/lib/types";

export interface ActionState {
  error?: string;
  ok?: boolean;
}

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sesi Anda habis, silakan masuk lagi.");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile) throw new Error("Akun Anda belum terdaftar sebagai staf.");
  return { supabase, user, role: (profile as { role: string }).role };
}

export async function createOrder(input: unknown): Promise<ActionState & { orderId?: string }> {
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const data = parsed.data;

  let supabase;
  try {
    ({ supabase } = await requireUser());
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal memeriksa sesi." };
  }

  const orderedAt = new Date(data.ordered_at);
  if (Number.isNaN(orderedAt.getTime())) return { error: "Tanggal & jam tidak valid." };

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      shopee_order_no: data.shopee_order_no || null,
      customer_name: data.customer_name,
      tracking_no: data.tracking_no || null,
      ordered_at: orderedAt.toISOString(),
      note: data.note || null,
      amount_received: data.amount_received ?? null,
    } as never)
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") return { error: "Nomor pesanan Shopee sudah pernah dicatat." };
    return { error: "Gagal menyimpan pesanan. Coba lagi." };
  }

  const orderId = (order as { id: string }).id;
  const items = data.items.map((i) => ({
    order_id: orderId,
    product_id: i.product_id ?? null,
    product_name: i.product_name,
    qty: i.qty,
    unit_price: i.unit_price,
  }));
  const { error: itemError } = await supabase.from("order_items").insert(items as never);
  if (itemError) {
    await supabase.from("orders").delete().eq("id", orderId);
    return { error: "Gagal menyimpan produk pesanan." };
  }

  revalidatePath("/", "layout");
  return { ok: true, orderId };
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<ActionState> {
  const parsed = statusSchema.safeParse({ id, status });
  if (!parsed.success) return { error: "Status tidak valid." };
  try {
    const { supabase } = await requireUser();
    const { error } = await supabase.from("orders").update({ status: parsed.data.status } as never).eq("id", id);
    if (error) return { error: "Gagal mengubah status." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal mengubah status." };
  }
}

export async function updateTracking(id: string, trackingNo: string): Promise<ActionState> {
  const parsed = trackingSchema.safeParse({ id, tracking_no: trackingNo });
  if (!parsed.success) return { error: "Nomor resi tidak valid." };
  try {
    const { supabase } = await requireUser();
    const { error } = await supabase
      .from("orders")
      .update({ tracking_no: parsed.data.tracking_no || null } as never)
      .eq("id", id);
    if (error) return { error: "Gagal menyimpan resi." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menyimpan resi." };
  }
}

export async function deleteOrder(id: string): Promise<ActionState> {
  try {
    const { supabase, role } = await requireUser();
    if (role !== "pemilik") return { error: "Hanya pemilik yang boleh menghapus pesanan." };
    const { error } = await supabase.from("orders").delete().eq("id", id);
    if (error) return { error: "Gagal menghapus pesanan." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menghapus pesanan." };
  }
}

export async function createOrderAndRedirect(input: unknown, addAnother: boolean): Promise<ActionState> {
  const res = await createOrder(input);
  if (res.error) return res;
  if (addAnother) return { ok: true };
  redirect(`/pesanan/${res.orderId}`);
}
