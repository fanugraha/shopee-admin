"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { categorySchema, holidaySchema, productSchema, settingsSchema } from "@/lib/schemas";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import type { ActionState } from "./orders";

async function requireOwner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sesi Anda habis, silakan masuk lagi.");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if ((profile as { role: string } | null)?.role !== "pemilik") {
    throw new Error("Hanya pemilik yang boleh mengubah pengaturan.");
  }
  return { supabase, user };
}

export async function updateSettings(input: unknown): Promise<ActionState> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  try {
    const { supabase } = await requireOwner();
    const { error } = await supabase
      .from("settings")
      .update({ ...parsed.data, updated_at: new Date().toISOString() } as never)
      .eq("id", 1);
    if (error) return { error: "Gagal menyimpan pengaturan." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menyimpan pengaturan." };
  }
}

export async function saveProduct(input: unknown): Promise<ActionState> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  try {
    const { supabase } = await requireOwner();
    const data = parsed.data;
    const payload = {
      name: data.name,
      price: data.price,
      hpp: data.hpp ?? null,
      is_active: data.is_active,
      sort_order: data.sort_order,
    };
    const { error } = data.id
      ? await supabase.from("products").update(payload as never).eq("id", data.id)
      : await supabase.from("products").insert(payload as never);
    if (error) {
      if (error.code === "23505") return { error: "Nama produk sudah ada." };
      return { error: "Gagal menyimpan produk." };
    }
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menyimpan produk." };
  }
}

export async function deleteProduct(id: string): Promise<ActionState> {
  try {
    const { supabase } = await requireOwner();
    const { error } = await supabase.from("products").update({ is_active: false } as never).eq("id", id);
    if (error) return { error: "Gagal menonaktifkan produk." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menonaktifkan produk." };
  }
}

export async function addHoliday(input: unknown): Promise<ActionState> {
  const parsed = holidaySchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  try {
    const { supabase } = await requireOwner();
    const { error } = await supabase.from("holidays").insert(parsed.data as never);
    if (error) return { error: "Gagal menambah tanggal libur." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menambah tanggal libur." };
  }
}

export async function removeHoliday(day: string): Promise<ActionState> {
  try {
    const { supabase } = await requireOwner();
    const { error } = await supabase.from("holidays").delete().eq("day", day);
    if (error) return { error: "Gagal menghapus tanggal libur." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menghapus tanggal libur." };
  }
}

export async function addCategory(input: unknown): Promise<ActionState> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { error: "Nama kategori tidak valid." };
  try {
    const { supabase } = await requireOwner();
    const { error } = await supabase.from("expense_categories").insert({ name: parsed.data.name } as never);
    if (error) return { error: error.code === "23505" ? "Kategori sudah ada." : "Gagal menambah kategori." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menambah kategori." };
  }
}

export async function deleteCategory(id: number): Promise<ActionState> {
  try {
    const { supabase } = await requireOwner();
    const { error } = await supabase.from("expense_categories").delete().eq("id", id);
    if (error) return { error: "Kategori masih dipakai belanja, tidak bisa dihapus." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menghapus kategori." };
  }
}

export async function updateRole(profileId: string, role: "pemilik" | "admin"): Promise<ActionState> {
  try {
    const { supabase, user } = await requireOwner();
    if (profileId === user.id) return { error: "Tidak bisa mengubah peran akun sendiri." };
    const { error } = await supabase.from("profiles").update({ role } as never).eq("id", profileId);
    if (error) return { error: "Gagal mengubah peran." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal mengubah peran." };
  }
}


function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diatur di server.");
  return createAdminClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function uploadLogo(formData: FormData): Promise<ActionState & { logoUrl?: string }> {
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return { error: "Pilih file gambar logo dulu." };
  if (file.size > 2 * 1024 * 1024) return { error: "Ukuran logo maksimal 2 MB." };
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  if (!["png", "jpg", "jpeg", "webp", "svg"].includes(ext)) return { error: "Format harus PNG, JPG, WEBP, atau SVG." };

  try {
    const { supabase } = await requireOwner();
    const path = `logo-${Date.now()}.${ext}`;
    const bytes = await file.arrayBuffer();
    const { error: upError } = await supabase.storage.from("store-assets").upload(path, bytes, {
      contentType: file.type || "image/png",
      upsert: true,
    });
    if (upError) return { error: "Gagal mengunggah logo." };
    const { data } = supabase.storage.from("store-assets").getPublicUrl(path);
    const logoUrl = data.publicUrl;
    const { error } = await supabase.from("settings").update({ logo_url: logoUrl, updated_at: new Date().toISOString() } as never).eq("id", 1);
    if (error) return { error: "Gagal menyimpan logo." };
    revalidatePath("/", "layout");
    return { ok: true, logoUrl };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal mengunggah logo." };
  }
}

export async function removeLogo(): Promise<ActionState> {
  try {
    const { supabase } = await requireOwner();
    const { error } = await supabase.from("settings").update({ logo_url: null } as never).eq("id", 1);
    if (error) return { error: "Gagal menghapus logo." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menghapus logo." };
  }
}

export async function createAdmin(input: { full_name: string; email: string; password: string }): Promise<ActionState> {
  if (!input.full_name.trim()) return { error: "Nama wajib diisi." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email)) return { error: "Email tidak valid." };
  if (input.password.length < 6) return { error: "Password minimal 6 karakter." };
  try {
    const { supabase } = await requireOwner();
    const { data: existing } = await supabase.from("profiles").select("id").limit(1);
    if (!existing || existing.length === 0) return { error: "Akun pemilik belum ada." };
    const admin = adminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email: input.email.trim(),
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.full_name.trim() },
    });
    if (error) {
      if (error.message.toLowerCase().includes("already")) return { error: "Email sudah terdaftar." };
      return { error: "Gagal menambah admin." };
    }
    if (data.user) {
      await supabase.from("profiles").update({ role: "admin" } as never).eq("id", data.user.id);
    }
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menambah admin." };
  }
}

export async function deleteAdmin(profileId: string): Promise<ActionState> {
  try {
    const { supabase, user } = await requireOwner();
    if (profileId === user.id) return { error: "Tidak bisa menghapus akun sendiri." };
    const { data: target } = await supabase.from("profiles").select("id, role").eq("id", profileId).maybeSingle();
    if (!target) return { error: "Akun tidak ditemukan." };
    if ((target as { role: string }).role === "pemilik") {
      const { data: owners } = await supabase.from("profiles").select("id").eq("role", "pemilik");
      if (((owners as { id: string }[]) ?? []).length <= 1) return { error: "Ini satu-satunya pemilik, tidak bisa dihapus." };
    }
    const admin = adminClient();
    const { error } = await admin.auth.admin.deleteUser(profileId);
    if (error) return { error: "Gagal menghapus akun admin." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menghapus akun admin." };
  }
}
