import { PageHeader } from "@/components/ui";
import { AccountManager } from "@/components/settings/AccountManager";
import { getSessionProfile, listProfiles } from "@/server/queries/data";

export const dynamic = "force-dynamic";

export default async function AccountsSettingsPage() {
  const [profiles, session] = await Promise.all([listProfiles(), getSessionProfile()]);
  return (
    <>
      <PageHeader title="Akun" subtitle="Tambah atau atur peran admin." />
      <AccountManager profiles={profiles} currentUserId={session?.userId ?? ""} />
    </>
  );
}
