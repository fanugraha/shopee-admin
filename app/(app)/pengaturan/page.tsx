import { PageHeader } from "@/components/ui";
import { StoreFeeForm } from "@/components/settings/StoreFeeForm";
import { getSettings } from "@/server/queries/data";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSettings();
  return (
    <>
      <PageHeader title="Pengaturan" subtitle="Toko & potongan Shopee. Mengubah pengaturan tidak mengubah pesanan lama." />
      <StoreFeeForm
        storeName={settings.store_name}
        feePercent={Number(settings.fee_percent)}
        feeFixed={settings.fee_fixed}
        logoUrl={settings.logo_url}
      />
    </>
  );
}
