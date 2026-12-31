import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/catalog";
import { getLowestPriceCents, getPrimaryImage } from "@/lib/catalog-utils";
import { getSiteUrl } from "@/lib/format";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Piece Not Found" };

  return {
    title: product.title,
    description: product.description,
    openGraph: {
      title: `${product.title} — Max Jewels`,
      description: product.description,
      images: [getPrimaryImage(product)],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const siteUrl = getSiteUrl();
  const lowestZar = (getLowestPriceCents(product) / 100).toFixed(2);
  const inStock = product.variants.some((v) => v.stock_qty > 0);
  const img = getPrimaryImage(product);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: [img.startsWith("http") ? img : `${siteUrl}${img}`],
    sku: product.variants[0]?.sku,
    brand: {
      "@type": "Brand",
      name: "Max Jewels",
    },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "ZAR",
      lowPrice: lowestZar,
      offerCount: product.variants.length,
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${siteUrl}/products/${product.slug}`,
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav className="mb-8 flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#9CA3AF]">
        <Link href="/" className="hover:text-[#D4AF37]">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#D4AF37]">
          Shop
        </Link>
        {product.category ? (
          <>
            <span>/</span>
            <Link
              href={`/shop?category=${product.category.slug}`}
              className="hover:text-[#D4AF37]"
            >
              {product.category.name}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <span className="text-[#E5E7EB]">{product.title}</span>
      </nav>

      <ProductDetailClient product={product} />
    </div>
  );
}
