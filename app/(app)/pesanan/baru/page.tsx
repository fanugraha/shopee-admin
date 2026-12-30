import { PageHeader } from "@/components/ui";
import { OrderForm } from "@/components/orders/OrderForm";
import { getProducts, getSettings } from "@/server/queries/data";

export const dynamic = "force-dynamic";

export default async function NewOrderPage() {
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  const active = products.filter((p) => p.is_active);

  return (
    <>
      <PageHeader
        title="Tambah pesanan"
        subtitle="Salin data dari Shopee Seller Centre. Tanggal dan jam terisi otomatis."
      />
      <OrderForm
        products={active}
        feePercent={Number(settings.fee_percent)}
        feeFixed={settings.fee_fixed}
        cutoffTime={settings.cutoff_time.slice(0, 5)}
        shipOnSunday={settings.ship_on_sunday}
      />
    </>
  );
}
