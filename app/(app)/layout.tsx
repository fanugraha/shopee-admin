import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { getSessionProfile, getSettings } from "@/server/queries/data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionProfile();
  if (!session?.profile) {
    redirect("/login");
  }
  const settings = await getSettings();
  return <AppShell profile={session.profile} logoUrl={settings.logo_url}>{children}</AppShell>;
}
