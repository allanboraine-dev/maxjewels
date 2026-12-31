"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Lock, CheckCircle2, AlertTriangle, MessageCircle } from "lucide-react";
import { useCart } from "./CartProvider";
import { JewelryImage } from "./JewelryImage";
import { formatZar, sanitizeWhatsappPhone } from "@/lib/format";
import { trackBeginCheckout, trackPurchase } from "@/lib/analytics";

export function CheckoutClient({
  statusParam,
  orderRefParam,
  isDemo = false,
}: {
  statusParam?: string;
  orderRefParam?: string;
  isDemo?: boolean;
}) {
  const { items, subtotalCentsZar, clearCart } = useCart();
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (statusParam === "success" && orderRefParam) {
      trackPurchase({
        transactionId: orderRefParam,
        totalZar: subtotalCentsZar / 100,
        items: items.map((i) => ({
          item_id: i.sku,
          item_name: i.productTitle,
          item_category: i.categorySlug,
          item_variant: i.variantLabel,
          price: i.priceCentsZar / 100,
          quantity: i.qty,
        })),
      });
      clearCart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusParam, orderRefParam]);

  if (statusParam === "success") {
    return (
      <div className="mx-auto max-w-xl border hairline bg-[#13161D] p-10 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#D4AF37]" />
        <h1 className="mt-4 font-display text-3xl text-[#E5E7EB]">
          Order Received
        </h1>
        <p className="mt-2 text-sm text-[#9CA3AF]">
          Thank you for your order with Max Jewels. Reference:{" "}
          <span className="font-mono text-[#D4AF37]">
            {orderRefParam ?? "Pending"}
          </span>
        </p>
        <p className="mt-3 text-xs text-[#9CA3AF]">
          {isDemo
            ? "MVP Demo Mode: This was a simulated Yoco payment — no real card was charged and no live order was written."
            : "Our Kimberley atelier confirms stock automatically once Yoco settles the payment webhook."}
        </p>
        <Link
          href="/shop"
          className="btn-gold mt-7 inline-block px-7 py-3 text-xs font-semibold uppercase tracking-[0.2em]"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    trackBeginCheckout(
      items.map((i) => ({
        item_id: i.sku,
        item_name: i.productTitle,
        item_category: i.categorySlug,
        item_variant: i.variantLabel,
        price: i.priceCentsZar / 100,
        quantity: i.qty,
      })),
      subtotalCentsZar / 100
    );

    try {
      const res = await fetch("/api/payments/yoco/create-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          items: items.map((i) => ({ sku: i.sku, qty: i.qty })),
        }),
      });
      const data = (await res.json()) as {
        redirectUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.redirectUrl) {
        setError(data.error ?? "Unable to initiate Yoco checkout.");
        setSubmitting(false);
        return;
      }
      window.location.href = data.redirectUrl;
    } catch {
      setError("Network error while connecting to checkout.");
      setSubmitting(false);
    }
  };

  const whatsappCheckoutUrl = (() => {
    const number = sanitizeWhatsappPhone(
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "27820000000"
    );
    const lines = items.map(
      (i) => `• ${i.productTitle} (${i.variantLabel}, SKU ${i.sku}) x${i.qty}`
    );
    const msg = [
      "Hello Max Jewels Concierge, I would like to place an order:",
      ...lines,
      `Estimated total: ${formatZar(subtotalCentsZar)}`,
      customerName ? `Name: ${customerName}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    return `https://wa.me/${number}?text=${encodeURIComponent(msg)}`;
  })();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl border hairline bg-[#13161D] p-10 text-center">
        <h1 className="font-display text-3xl text-[#E5E7EB]">Your bag is empty</h1>
        <p className="mt-2 text-xs text-[#9CA3AF]">
          Add a piece to your bag before proceeding to checkout.
        </p>
        <Link
          href="/shop"
          className="btn-gold mt-6 inline-block px-7 py-3 text-xs font-semibold uppercase tracking-[0.2em]"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="border hairline bg-[#13161D] p-6 sm:p-8 lg:col-span-7"
      >
        <div className="flex items-center gap-2 text-[#D4AF37]">
          <Lock className="h-4 w-4" />
          <span className="text-[11px] uppercase tracking-[0.24em]">
            Encrypted Yoco Checkout
          </span>
        </div>
        <h1 className="mt-2 font-display text-3xl text-[#E5E7EB]">
          Delivery & Contact Details
        </h1>

        {statusParam === "cancelled" || statusParam === "failed" ? (
          <div className="mt-4 flex items-center gap-2 border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Your previous payment attempt was {statusParam}. You may try again below.
            </span>
          </div>
        ) : null}

        {error ? (
          <div className="mt-4 border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
            {error}
          </div>
        ) : null}

        <div className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="checkout-name"
              className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
            >
              Full Name
            </label>
            <input
              id="checkout-name"
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Thandi Mokoena"
              className="mt-2 w-full border hairline bg-[#0B0C10] px-4 py-2.5 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="checkout-email"
                className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
              >
                Email Address
              </label>
              <input
                id="checkout-email"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.co.za"
                className="mt-2 w-full border hairline bg-[#0B0C10] px-4 py-2.5 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-phone"
                className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
              >
                WhatsApp / Phone Number
              </label>
              <input
                id="checkout-phone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="082 123 4567"
                className="mt-2 w-full border hairline bg-[#0B0C10] px-4 py-2.5 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <button
            type="submit"
            disabled={submitting}
            className="btn-gold w-full py-3.5 text-xs font-semibold uppercase tracking-[0.22em]"
          >
            {submitting
              ? "Preparing Yoco Session..."
              : `Pay Securely with Yoco (${formatZar(subtotalCentsZar)})`}
          </button>

          <a
            href={whatsappCheckoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline flex w-full items-center justify-center gap-2 py-3 text-xs uppercase tracking-[0.2em]"
          >
            <MessageCircle className="h-4 w-4 text-[#D4AF37]" />
            Order via WhatsApp Concierge
          </a>
        </div>
      </form>

      {/* Order Summary */}
      <aside className="border hairline bg-[#13161D] p-6 sm:p-8 lg:col-span-5">
        <h2 className="font-display text-2xl text-[#E5E7EB]">Order Summary</h2>
        <ul className="mt-5 space-y-4 border-b hairline pb-5">
          {items.map((item) => (
            <li key={item.sku} className="flex gap-3">
              <div className="w-16 shrink-0">
                <JewelryImage
                  src={item.imageUrl}
                  alt={item.productTitle}
                  aspect="square"
                  sizes="64px"
                />
              </div>
              <div className="flex flex-1 justify-between gap-2 text-xs">
                <div>
                  <p className="font-medium text-[#E5E7EB]">{item.productTitle}</p>
                  <p className="text-[#9CA3AF]">
                    {item.variantLabel} · Qty {item.qty}
                  </p>
                  <p className="text-[10px] text-[#9CA3AF]">SKU: {item.sku}</p>
                </div>
                <span className="tabular-nums text-[#D4AF37]">
                  {formatZar(item.priceCentsZar * item.qty)}
                </span>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-5 space-y-2 text-xs">
          <div className="flex justify-between text-[#9CA3AF]">
            <span>Subtotal</span>
            <span className="tabular-nums text-[#E5E7EB]">
              {formatZar(subtotalCentsZar)}
            </span>
          </div>
          <div className="flex justify-between text-[#9CA3AF]">
            <span>Insured Courier (SA)</span>
            <span className="text-[#D4AF37]">Complimentary</span>
          </div>
          <div className="flex justify-between border-t hairline pt-3 text-sm font-medium">
            <span className="text-[#E5E7EB]">Total (ZAR)</span>
            <span className="tabular-nums text-[#D4AF37]">
              {formatZar(subtotalCentsZar)}
            </span>
          </div>
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-[#9CA3AF]">
          Prices and stock availability are always re-verified on the server before
          charging via Yoco.
        </p>
      </aside>
    </div>
  );
}
