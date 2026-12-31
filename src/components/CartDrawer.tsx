"use client";

import Link from "next/link";
import { X, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "./CartProvider";
import { JewelryImage } from "./JewelryImage";
import { formatZar } from "@/lib/format";

export function CartDrawer() {
  const { items, subtotalCentsZar, isDrawerOpen, closeDrawer, updateQty, removeItem } =
    useCart();

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={closeDrawer}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Shopping bag"
        className="relative flex h-full w-full max-w-md flex-col border-l hairline bg-[#13161D] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b hairline px-6 py-5">
          <div>
            <h2 className="font-display text-2xl tracking-[0.12em] text-[#E5E7EB]">
              Your Bag
            </h2>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#9CA3AF]">
              Insured courier delivery across SA
            </p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close shopping bag"
            className="p-1 text-[#9CA3AF] hover:text-[#D4AF37]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-display text-xl text-[#E5E7EB]">Your bag is empty</p>
              <p className="mt-2 max-w-xs text-xs text-[#9CA3AF]">
                Explore fine bracelets, earrings, and necklaces crafted for lasting luminosity.
              </p>
              <Link
                href="/shop"
                onClick={closeDrawer}
                className="btn-gold mt-6 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.2em]"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            <ul className="space-y-5">
              {items.map((item) => (
                <li
                  key={item.sku}
                  className="flex gap-4 border-b hairline pb-5 last:border-b-0"
                >
                  <div className="w-20 shrink-0">
                    <JewelryImage
                      src={item.imageUrl}
                      alt={item.productTitle}
                      aspect="square"
                      sizes="80px"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.productSlug}`}
                          onClick={closeDrawer}
                          className="text-sm font-medium text-[#E5E7EB] hover:text-[#D4AF37]"
                        >
                          {item.productTitle}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.sku)}
                          aria-label={`Remove ${item.productTitle}`}
                          className="text-[#9CA3AF] hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-[#9CA3AF]">
                        {item.variantLabel} · {item.sku}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center border hairline">
                        <button
                          type="button"
                          onClick={() => updateQty(item.sku, item.qty - 1)}
                          aria-label="Decrease quantity"
                          className="px-2 py-1 text-[#9CA3AF] hover:text-[#E5E7EB]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2.5 text-xs tabular-nums text-[#E5E7EB]">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.sku, item.qty + 1)}
                          aria-label="Increase quantity"
                          className="px-2 py-1 text-[#9CA3AF] hover:text-[#E5E7EB]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-medium tabular-nums text-[#D4AF37]">
                        {formatZar(item.priceCentsZar * item.qty)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 ? (
          <div className="border-t hairline bg-[#0B0C10]/60 px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="uppercase tracking-[0.16em] text-[#9CA3AF]">Subtotal</span>
              <span className="font-medium tabular-nums text-[#E5E7EB]">
                {formatZar(subtotalCentsZar)}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#9CA3AF]">
              Final total verified server-side at Yoco checkout.
            </p>
            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="btn-gold mt-4 block w-full py-3 text-center text-xs font-semibold uppercase tracking-[0.22em]"
            >
              Proceed to Checkout
            </Link>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
