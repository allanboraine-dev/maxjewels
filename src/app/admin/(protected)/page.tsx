import type { Metadata } from "next";
import { getActiveProducts, getCategories } from "@/lib/catalog";
import { AdminCatalogManager } from "@/components/AdminCatalogManager";

export const metadata: Metadata = {
  title: "Admin Catalog",
};

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage() {
  const [products, categories] = await Promise.all([
    getActiveProducts(),
    getCategories(),
  ]);

  return <AdminCatalogManager products={products} categories={categories} />;
}
