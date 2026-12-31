import type { Product } from "./types";

export function getLowestPriceCents(product: Product): number {
  if (!product.variants.length) return 0;
  return Math.min(...product.variants.map((v) => v.price_cents_zar));
}

export function getPrimaryImage(product: Product): string {
  for (const variant of product.variants) {
    if (variant.image_urls && variant.image_urls.length > 0 && variant.image_urls[0]) {
      return variant.image_urls[0];
    }
  }
  return "/images/placeholder-jewelry.svg";
}
