import { NextResponse } from "next/server";
import { getActiveProducts } from "@/lib/catalog";
import { escapeCsvCell, getSiteUrl } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const products = await getActiveProducts();
  const siteUrl = getSiteUrl();

  const header = [
    "id",
    "title",
    "description",
    "availability",
    "condition",
    "price",
    "link",
    "image_link",
    "brand",
    "google_product_category",
    "product_type",
    "item_group_id",
  ].join(",");

  const lines: string[] = [header];

  for (const product of products) {
    const categoryName = product.category?.name ?? "Jewelry";
    const googleCat =
      product.category?.slug === "bracelets"
        ? "Apparel & Accessories > Jewelry > Bracelets"
        : product.category?.slug === "earrings"
          ? "Apparel & Accessories > Jewelry > Earrings"
          : "Apparel & Accessories > Jewelry > Necklaces";

    for (const variant of product.variants) {
      const priceZar = (variant.price_cents_zar / 100).toFixed(2);
      const imagePath = variant.image_urls[0] || "/images/placeholder-jewelry.svg";
      const imageLink = imagePath.startsWith("http") ? imagePath : `${siteUrl}${imagePath}`;
      const availability = variant.stock_qty > 0 ? "in stock" : "out of stock";
      const row = [
        variant.sku,
        `${product.title} — ${variant.label}`,
        product.description || `${product.title} in ${product.finish}.`,
        availability,
        "new",
        `${priceZar} ZAR`,
        `${siteUrl}/products/${product.slug}?sku=${encodeURIComponent(variant.sku)}`,
        imageLink,
        "Max Jewels",
        googleCat,
        categoryName,
        product.slug,
      ]
        .map(escapeCsvCell)
        .join(",");
      lines.push(row);
    }
  }

  return new NextResponse(`\uFEFF${lines.join("\n")}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'inline; filename="max-jewels-meta-catalog.csv"',
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
