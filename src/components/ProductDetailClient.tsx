"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageCircle, ShoppingBag, ZoomIn, Check } from "lucide-react";
import type { Product } from "@/lib/types";
import { JewelryImage } from "./JewelryImage";
import { useCart } from "./CartProvider";
import { buildWhatsappInquiryUrl, formatZar, getSiteUrl } from "@/lib/format";
import { trackViewItem } from "@/lib/analytics";

export function ProductDetailClient({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const selectedVariant = product.variants[selectedIdx] ?? product.variants[0];

  const galleryImages = useMemo(() => {
    const imgs = selectedVariant?.image_urls?.filter(Boolean) ?? [];
    return imgs.length > 0 ? imgs : ["/images/placeholder-jewelry.svg"];
  }, [selectedVariant]);

  const activeImage = galleryImages[activeImageIdx] ?? galleryImages[0];

  useEffect(() => {
    if (!selectedVariant) return;
    trackViewItem({
      item_id: selectedVariant.sku,
      item_name: product.title,
      item_category: product.category?.slug,
      item_variant: selectedVariant.label,
      price: selectedVariant.price_cents_zar / 100,
      quantity: 1,
    });
  }, [product, selectedVariant]);

  if (!selectedVariant) {
    return (
      <div className="border hairline bg-[#13161D] p-10 text-center text-sm text-[#9CA3AF]">
        This piece is currently unavailable.
      </div>
    );
  }

  const productUrl = `${getSiteUrl()}/products/${product.slug}?sku=${encodeURIComponent(
    selectedVariant.sku
  )}`;
  const whatsappUrl = buildWhatsappInquiryUrl({
    title: product.title,
    sku: selectedVariant.sku,
    variantLabel: selectedVariant.label,
    priceCentsZar: selectedVariant.price_cents_zar,
    url: productUrl,
  });

  const handleAddToBag = () => {
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productTitle: product.title,
      variantLabel: selectedVariant.label,
      sku: selectedVariant.sku,
      priceCentsZar: selectedVariant.price_cents_zar,
      imageUrl: galleryImages[0],
      qty: 1,
      maxStock: selectedVariant.stock_qty,
      finish: product.finish,
      categorySlug: product.category?.slug ?? "jewelry",
    });
  };

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      {/* Gallery */}
      <div className="lg:col-span-7">
        <div
          className="group relative cursor-zoom-in overflow-hidden border hairline bg-[#13161D]"
          onClick={() => setZoomed((z) => !z)}
        >
          <JewelryImage
            src={activeImage}
            alt={`${product.title} — ${selectedVariant.label}`}
            aspect="portrait"
            priority
            sizes="(max-width: 1024px) 100vw, 55vw"
            imgClassName={`transition-transform duration-500 ${
              zoomed ? "scale-150" : "group-hover:scale-105"
            }`}
          />
          <span className="absolute bottom-4 right-4 flex items-center gap-1.5 border border-white/15 bg-[#0B0C10]/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#E5E7EB]">
            <ZoomIn className="h-3.5 w-3.5 text-[#D4AF37]" />
            {zoomed ? "Reset Zoom" : "Click to Zoom"}
          </span>
        </div>

        {galleryImages.length > 1 ? (
          <div className="mt-4 grid grid-cols-4 gap-3">
            {galleryImages.map((img, i) => (
              <button
                key={`${img}-${i}`}
                type="button"
                onClick={() => {
                  setActiveImageIdx(i);
                  setZoomed(false);
                }}
                className={`border ${
                  i === activeImageIdx ? "border-[#D4AF37]" : "hairline"
                } overflow-hidden`}
              >
                <JewelryImage
                  src={img}
                  alt={`${product.title} view ${i + 1}`}
                  aspect="square"
                  sizes="120px"
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Product Info */}
      <div className="lg:col-span-5">
        <p className="text-[11px] uppercase tracking-[0.26em] text-[#D4AF37]">
          {product.category?.name ?? "Fine Jewelry"} · {product.finish}
        </p>
        <h1 className="mt-3 font-display text-4xl tracking-[0.04em] text-[#E5E7EB]">
          {product.title}
        </h1>
        <p className="mt-3 text-2xl font-medium tabular-nums text-[#D4AF37]">
          {formatZar(selectedVariant.price_cents_zar)}
        </p>

        <p className="mt-5 text-sm leading-relaxed text-[#9CA3AF]">
          {product.description}
        </p>

        {/* Variant Selector */}
        <div className="mt-8 border-t hairline pt-6">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#9CA3AF]">
              Select Option
            </span>
            <span className="text-[11px] tabular-nums text-[#9CA3AF]">
              SKU: {selectedVariant.sku}
            </span>
          </div>

          <div className="mt-3 grid gap-2.5">
            {product.variants.map((variant, idx) => {
              const isSelected = idx === selectedIdx;
              const isOut = variant.stock_qty === 0;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(idx);
                    setActiveImageIdx(0);
                    setZoomed(false);
                  }}
                  className={`flex items-center justify-between border px-4 py-3 text-left transition-colors ${
                    isSelected
                      ? "border-[#D4AF37] bg-[#D4AF37]/10"
                      : "hairline bg-[#13161D] hover:border-white/25"
                  }`}
                >
                  <div>
                    <p className="text-sm text-[#E5E7EB]">{variant.label}</p>
                    <p className="text-[11px] text-[#9CA3AF]">
                      {isOut
                        ? "Out of stock"
                        : variant.stock_qty <= 3
                          ? `Low stock — only ${variant.stock_qty} left`
                          : `${variant.stock_qty} in stock`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm tabular-nums text-[#D4AF37]">
                      {formatZar(variant.price_cents_zar)}
                    </span>
                    {isSelected ? <Check className="h-4 w-4 text-[#D4AF37]" /> : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-7 space-y-3">
          <button
            type="button"
            disabled={selectedVariant.stock_qty <= 0}
            onClick={handleAddToBag}
            className="btn-gold flex w-full items-center justify-center gap-2.5 py-3.5 text-xs font-semibold uppercase tracking-[0.22em]"
          >
            <ShoppingBag className="h-4 w-4" />
            {selectedVariant.stock_qty > 0 ? "Add to Bag" : "Out of Stock"}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline flex w-full items-center justify-center gap-2.5 py-3.5 text-xs uppercase tracking-[0.2em]"
          >
            <MessageCircle className="h-4 w-4 text-[#D4AF37]" />
            Inquire on WhatsApp (SKU {selectedVariant.sku})
          </a>
        </div>

        {/* Assurance Block */}
        <div className="mt-8 border hairline bg-[#13161D] p-5 text-xs leading-relaxed text-[#9CA3AF]">
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
            Max Jewels Promise
          </p>
          <ul className="mt-2.5 space-y-1.5">
            <li>• Insured courier delivery across South Africa</li>
            <li>• Signature dark gift box included with every piece</li>
            <li>• Secured Yoco card & instant EFT checkout</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
