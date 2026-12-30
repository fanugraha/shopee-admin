import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { ExpenseSection } from "@/components/expenses/ExpenseSection";
import { getExpenseCategories, getSessionProfile, listExpenses } from "@/server/queries/data";
import { formatMonth, jakartaDate, jakartaMonthRange } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  const session = await getSessionProfile();
  if (session?.profile?.role !== "pemilik") redirect("/");

  const { start, end } = jakartaMonthRange();
  const [categories, expenses] = await Promise.all([getExpenseCategories(), listExpenses(start, end)]);

  return (
    <>
      <PageHeader title="Belanja" subtitle={`Pengeluaran toko · ${formatMonth(start)}`} />
      <ExpenseSection categories={categories} expenses={expenses} today={jakartaDate()} />
    </>
  );
}
