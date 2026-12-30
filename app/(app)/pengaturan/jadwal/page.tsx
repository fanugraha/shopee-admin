import { PageHeader } from "@/components/ui";
import { ScheduleForm } from "@/components/settings/ScheduleForm";
import { getHolidays, getSettings } from "@/server/queries/data";

export const dynamic = "force-dynamic";

export default async function ScheduleSettingsPage() {
  const [settings, holidays] = await Promise.all([getSettings(), getHolidays()]);
  return (
    <>
      <PageHeader title="Jadwal kirim" subtitle="Atur batas jam kirim, hari Minggu, dan tanggal libur." />
      <ScheduleForm
        cutoffTime={settings.cutoff_time}
        shipOnSunday={settings.ship_on_sunday}
        feePercent={Number(settings.fee_percent)}
        feeFixed={settings.fee_fixed}
        storeName={settings.store_name}
        holidays={holidays}
      />
    </>
  );
}
