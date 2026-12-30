import { PageHeader } from "@/components/ui";
import { ProductManager } from "@/components/settings/ProductManager";
import { getProducts } from "@/server/queries/data";

export const dynamic = "force-dynamic";

export default async function ProductsSettingsPage() {
  const products = await getProducts();
  return (
    <>
      <PageHeader title="Produk & harga" subtitle="Daftar produk yang bisa dipilih saat menambah pesanan." />
      <ProductManager products={products} />
    </>
  );
}
