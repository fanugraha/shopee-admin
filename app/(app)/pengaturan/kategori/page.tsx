import { PageHeader } from "@/components/ui";
import { CategoryManager } from "@/components/settings/CategoryManager";
import { getExpenseCategories } from "@/server/queries/data";

export const dynamic = "force-dynamic";

export default async function CategoriesSettingsPage() {
  const categories = await getExpenseCategories();
  return (
    <>
      <PageHeader title="Kategori belanja" subtitle="Kategori yang dipakai saat mencatat pengeluaran." />
      <CategoryManager categories={categories} />
    </>
  );
}
