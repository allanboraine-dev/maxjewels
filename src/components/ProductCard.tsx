import Link from "next/link";
import { JewelryImage } from "./JewelryImage";
import { getLowestPriceCents, getPrimaryImage } from "@/lib/catalog-utils";
import { formatZarCompact } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const lowest = getLowestPriceCents(product);
  const imageSrc = getPrimaryImage(product);
  const totalStock = product.variants.reduce((acc, v) => acc + v.stock_qty, 0);

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block border hairline bg-[#13161D] transition-colors hover:border-[#D4AF37]/50"
    >
      <div className="relative overflow-hidden">
        <JewelryImage
          src={imageSrc}
          alt={product.title}
          aspect="portrait"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
        />
        {product.is_featured ? (
          <span className="absolute left-3 top-3 border border-[#D4AF37]/40 bg-[#0B0C10]/85 px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] text-[#D4AF37]">
            Featured
          </span>
        ) : null}
        {totalStock <= 3 && totalStock > 0 ? (
          <span className="absolute bottom-3 left-3 bg-[#0B0C10]/85 px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-[#E5E7EB]">
            Limited · {totalStock} left
          </span>
        ) : null}
      </div>

      <div className="p-4">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]">
          {product.category?.name ?? "Jewelry"} · {product.finish}
        </p>
        <h3 className="mt-1.5 font-display text-lg tracking-[0.04em] text-[#E5E7EB] group-hover:text-[#D4AF37]">
          {product.title}
        </h3>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-sm font-medium tabular-nums text-[#D4AF37]">
            {product.variants.length > 1 ? "From " : ""}
            {formatZarCompact(lowest)}
          </span>
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF]">
            {product.variants.length} option{product.variants.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>
    </Link>
  );
}
