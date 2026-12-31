import type { Metadata } from "next";
import { getActiveProducts, getCategories } from "@/lib/catalog";
import { ShopCatalogClient } from "@/components/ShopCatalogClient";

export const metadata: Metadata = {
  title: "Shop Fine Jewelry",
  description:
    "Browse Max Jewels bracelets, earrings, and necklaces. Filter by finish, category, and ZAR price.",
};

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const [products, categories] = await Promise.all([
    getActiveProducts(),
    getCategories(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="border-b hairline pb-6">
        <p className="text-[11px] uppercase tracking-[0.26em] text-[#D4AF37]">
          The Collection
        </p>
        <h1 className="mt-2 font-display text-4xl tracking-[0.06em] text-[#E5E7EB] sm:text-5xl">
          Fine Jewelry Catalogue
        </h1>
      </div>

      <div className="mt-8">
        <ShopCatalogClient
          products={products}
          categories={categories}
          initialCategory={params.category ?? "all"}
        />
      </div>
    </div>
  );
}
