"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { expenseSchema } from "@/lib/schemas";
import type { ActionState } from "./orders";

async function requireOwner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sesi Anda habis, silakan masuk lagi.");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if ((profile as { role: string } | null)?.role !== "pemilik") {
    throw new Error("Hanya pemilik yang boleh mengelola belanja dan laporan.");
  }
  return { supabase, user };
}

export async function createExpense(input: unknown): Promise<ActionState> {
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  try {
    const { supabase } = await requireOwner();
    const { error } = await supabase.from("expenses").insert({
      spent_on: parsed.data.spent_on,
      item: parsed.data.item,
      category_id: parsed.data.category_id,
      amount: parsed.data.amount,
      note: parsed.data.note || null,
    } as never);
    if (error) return { error: "Gagal menyimpan belanja." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menyimpan belanja." };
  }
}

export async function deleteExpense(id: string): Promise<ActionState> {
  try {
    const { supabase } = await requireOwner();
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    if (error) return { error: "Gagal menghapus belanja." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menghapus belanja." };
  }
}
