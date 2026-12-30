import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

function loadEnvLocal() {
  try {
    const raw = readFileSync(".env.local", "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    // .env.local tidak ada — pakai environment yang sudah ada
  }
}
loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Butuh NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY (boleh dari .env.local).");
  process.exit(1);
}
const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const firstLine = clean.split(/\r?\n/)[0] ?? "";
  const delim = firstLine.includes("\t") ? "\t" : firstLine.split(";").length > firstLine.split(",").length ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (inQuotes) {
      if (c === '"') {
        if (clean[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQuotes = false;
      } else cur += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delim) {
      row.push(cur);
      cur = "";
    } else if (c === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else if (c !== "\r") cur += c;
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim() !== ""));
}

function toObjects(rows: string[][]): Record<string, string>[] {
  const header = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? "").trim()])));
}

function num(v: string | undefined): number {
  if (!v) return 0;
  const n = Number(v.replace(/[^\d,-]/g, "").replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function parseDate(v: string): string {
  const s = v.trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return "";
}

function parseTime(v: string): string {
  const m = v.trim().match(/^(\d{1,2})[.:](\d{2})/);
  if (!m) return "00:00";
  return `${m[1].padStart(2, "0")}:${m[2]}`;
}

function toIso(date: string, time: string): string | null {
  if (!date) return null;
  const iso = `${date}T${time}:00+07:00`;
  return Number.isNaN(new Date(iso).getTime()) ? null : new Date(iso).toISOString();
}

function mapStatus(v: string): "belum_dikirim" | "dikirim" | "terantar" | "batal" | "retur" {
  const s = v.toLowerCase().replace(/[_-]/g, " ").trim();
  if (s.includes("terantar") || s.includes("diterima") || s.includes("selesai")) return "terantar";
  if (s.includes("batal")) return "batal";
  if (s.includes("retur")) return "retur";
  if (s.includes("dikirim")) return "dikirim";
  return "belum_dikirim";
}

async function importOrders(path: string) {
  const rows = toObjects(parseCsv(readFileSync(path, "utf8")));
  type Group = {
    orderNo: string | null;
    customer: string;
    tracking: string | null;
    note: string | null;
    date: string;
    time: string;
    status: string;
    amount: number | null;
    items: { product_name: string; qty: number; unit_price: number }[];
  };
  const groups = new Map<string, Group>();
  let auto = 0;
  for (const r of rows) {
    const orderNo = (r["no. pesanan"] || r["no pesanan"] || r["nomor pesanan"] || "").trim() || null;
    const combined = (r["tanggal + jam"] || r["tanggal+jam"] || "").trim();
    const date = parseDate(combined || r["tanggal"] || "");
    const time = parseTime(combined ? combined.split(/\s+/).slice(1).join(" ") || "00:00" : r["jam"] ?? "00:00");
    const key = orderNo ?? `__row${++auto}`;
    if (!groups.has(key)) {
      groups.set(key, {
        orderNo,
        customer: r["nama customer"] || r["customer"] || r["nama pembeli"] || "Tanpa nama",
        tracking: (r["no. resi"] || r["resi"] || "").trim() || null,
        note: (r["catatan"] || "").trim() || null,
        date,
        time,
        status: mapStatus(r["status"] ?? ""),
        amount: r["uang diterima"] ? num(r["uang diterima"]) : null,
        items: [],
      });
    }
    const qty = Math.max(1, num(r["jumlah"] || "1"));
    const price = num(r["harga shopee"] || r["harga"] || "0");
    groups.get(key)!.items.push({
      product_name: r["produk"] || "Produk",
      qty,
      unit_price: Math.round(price / qty),
    });
  }

  const { data: products } = await supabase.from("products").select("id, name");
  const productMap = new Map(((products as { id: string; name: string }[]) ?? []).map((p) => [p.name.toLowerCase(), p.id]));

  let inserted = 0;
  let skipped = 0;
  for (const g of groups.values()) {
    if (g.orderNo) {
      const { data: exists } = await supabase.from("orders").select("id").eq("shopee_order_no", g.orderNo).maybeSingle();
      if (exists) {
        skipped++;
        continue;
      }
    }
    const orderedAt = toIso(g.date, g.time);
    if (!orderedAt || g.items.length === 0) {
      console.warn("Lewati baris — tanggal/produk tidak valid:", g.orderNo ?? g.customer);
      skipped++;
      continue;
    }
    const { data: order, error } = await supabase
      .from("orders")
      .insert({
        shopee_order_no: g.orderNo,
        customer_name: g.customer,
        tracking_no: g.tracking,
        ordered_at: orderedAt,
        status: g.status,
        amount_received: g.amount,
        note: g.note,
        shipped_at: ["dikirim", "terantar"].includes(g.status) ? new Date().toISOString() : null,
        delivered_at: g.status === "terantar" ? new Date().toISOString() : null,
      })
      .select("id")
      .single();
    if (error || !order) {
      console.error("Gagal simpan pesanan", g.orderNo, error?.message);
      skipped++;
      continue;
    }
    const items = g.items.map((i) => ({
      order_id: (order as { id: string }).id,
      product_id: productMap.get(i.product_name.toLowerCase()) ?? null,
      product_name: i.product_name,
      qty: i.qty,
      unit_price: i.unit_price,
    }));
    const { error: itemErr } = await supabase.from("order_items").insert(items);
    if (itemErr) {
      console.error("Gagal simpan produk pesanan", g.orderNo, itemErr.message);
      await supabase.from("orders").delete().eq("id", (order as { id: string }).id);
      skipped++;
      continue;
    }
    inserted++;
  }
  console.log(`Pesanan: ${inserted} masuk, ${skipped} dilewati (duplikat/tidak valid).`);
}

async function ensureCategory(name: string): Promise<number> {
  const { data } = await supabase.from("expense_categories").select("id").eq("name", name).maybeSingle();
  if (data) return (data as { id: number }).id;
  const { data: created, error } = await supabase.from("expense_categories").insert({ name }).select("id").single();
  if (error || !created) throw new Error(`Gagal membuat kategori ${name}`);
  return (created as { id: number }).id;
}

async function importExpenses(path: string) {
  const rows = toObjects(parseCsv(readFileSync(path, "utf8")));
  let inserted = 0;
  let skipped = 0;
  for (const r of rows) {
    const spentOn = parseDate(r["tanggal"] || r["tgl"] || "");
    const item = (r["keterangan"] || r["item"] || r["nama"] || "").trim();
    const amount = num(r["jumlah"] || r["nominal"] || "0");
    if (!spentOn || !item || amount <= 0) {
      skipped++;
      continue;
    }
    const categoryName = (r["kategori"] || "Lainnya").trim() || "Lainnya";
    const categoryId = await ensureCategory(categoryName);
    const { error } = await supabase.from("expenses").insert({
      spent_on: spentOn,
      item,
      category_id: categoryId,
      amount,
      note: (r["catatan"] ?? "").trim() || null,
    });
    if (error) {
      console.error("Gagal simpan belanja", item, error.message);
      skipped++;
    } else inserted++;
  }
  console.log(`Belanja: ${inserted} masuk, ${skipped} dilewati.`);
}

const ordersPath = arg("orders");
const expensesPath = arg("expenses");
if (!ordersPath && !expensesPath) {
  console.log("Pemakaian: tsx scripts/import-sheet.ts --orders Pesanan.csv --expenses Belanja.csv");
  process.exit(0);
}
if (ordersPath) await importOrders(ordersPath);
if (expensesPath) await importExpenses(expensesPath);
