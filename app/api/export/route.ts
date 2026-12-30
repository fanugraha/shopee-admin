import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { createClient } from "@/lib/supabase/server";
import { getReport } from "@/server/queries/data";
import { formatDate } from "@/lib/format";
import type { Order, OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

function autoWidth(sheet: ExcelJS.Worksheet) {
  sheet.columns.forEach((col) => {
    let max = 12;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const len = String(cell.value ?? "").length + 2;
      if (len > max) max = len;
    });
    col.width = Math.min(max, 45);
  });
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const isOwner = (profile as { role?: string } | null)?.role === "pemilik";

  const type = new URL(request.url).searchParams.get("type") ?? "orders";
  const wb = new ExcelJS.Workbook();
  wb.created = new Date();

  if (type === "laporan") {
    if (!isOwner) return new Response("Forbidden", { status: 403 });
    const { monthly, productSales, expenses } = await getReport("tahun");

    const m = wb.addWorksheet("Per bulan");
    m.columns = [
      { header: "Bulan", key: "month" },
      { header: "Terjual", key: "items_sold" },
      { header: "Omzet", key: "gross" },
      { header: "Pendapatan bersih", key: "net_income" },
      { header: "Belanja", key: "expenses" },
      { header: "Untung bersih", key: "profit" },
    ];
    monthly.forEach((r) => m.addRow({ ...r, month: formatDate(`${r.month}T00:00:00+07:00`) }));
    m.getRow(1).font = { bold: true };
    autoWidth(m);

    const p = wb.addWorksheet("Per produk");
    p.columns = [
      { header: "Bulan", key: "month" },
      { header: "Produk", key: "product_name" },
      { header: "Terjual", key: "qty" },
      { header: "Omzet", key: "gross" },
    ];
    productSales.forEach((r) => p.addRow({ ...r, month: formatDate(`${r.month}T00:00:00+07:00`) }));
    p.getRow(1).font = { bold: true };
    autoWidth(p);

    const e = wb.addWorksheet("Belanja");
    e.columns = [
      { header: "Tanggal", key: "spent_on" },
      { header: "Keterangan", key: "item" },
      { header: "Kategori", key: "category" },
      { header: "Jumlah", key: "amount" },
    ];
    expenses.forEach((r) =>
      e.addRow({ spent_on: formatDate(r.spent_on), item: r.item, category: r.expense_categories?.name ?? "", amount: r.amount })
    );
    e.getRow(1).font = { bold: true };
    autoWidth(e);
  } else {
    const { data: ordersRaw } = await supabase.from("v_orders").select("*").order("ordered_at", { ascending: false });
    const orders = (ordersRaw as Order[]) ?? [];
    const { data: itemsRaw } = await supabase.from("order_items").select("*");
    const items = (itemsRaw as OrderItem[]) ?? [];

    const sheet = wb.addWorksheet("Pesanan");
    sheet.columns = [
      { header: "Tanggal", key: "ordered_at" },
      { header: "No. Pesanan", key: "shopee_order_no" },
      { header: "No. Resi", key: "tracking_no" },
      { header: "Customer", key: "customer_name" },
      { header: "Produk", key: "products" },
      { header: "Total Harga", key: "gross" },
      { header: "Pendapatan Bersih", key: "net_income" },
      { header: "Status", key: "status" },
      { header: "Kirim Paling Lambat", key: "ship_by" },
      { header: "Catatan", key: "note" },
    ];
    for (const o of orders) {
      const list = items.filter((i) => i.order_id === o.id);
      sheet.addRow({
        ordered_at: formatDate(o.ordered_at),
        shopee_order_no: o.shopee_order_no ?? "",
        tracking_no: o.tracking_no ?? "",
        customer_name: o.customer_name,
        products: list.map((i) => `${i.product_name} x${i.qty} @${i.unit_price}`).join("; "),
        gross: o.gross,
        net_income: o.net_income,
        status: o.status,
        ship_by: formatDate(o.ship_by),
        note: o.note ?? "",
      });
    }
    sheet.getRow(1).font = { bold: true };
    autoWidth(sheet);
  }

  const buffer = await wb.xlsx.writeBuffer();
  const filename = type === "laporan" ? "laporan-kunyah-yuk.xlsx" : "pesanan-kunyah-yuk.xlsx";
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
