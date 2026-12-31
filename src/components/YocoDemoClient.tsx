"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Lock, CreditCard, Building2, ArrowLeft, ShieldCheck } from "lucide-react";
import { formatZar } from "@/lib/format";

interface YocoDemoClientProps {
  orderRef: string;
  amountCents: number;
  customerName: string;
  customerEmail: string;
}

export function YocoDemoClient({
  orderRef,
  amountCents,
  customerName,
  customerEmail,
}: YocoDemoClientProps) {
  const router = useRouter();
  const [method, setMethod] = useState<"card" | "eft">("card");
  const [processing, setProcessing] = useState(false);

  const simulateResult = (status: "success" | "failed" | "cancelled") => {
    setProcessing(true);
    setTimeout(() => {
      const qs = new URLSearchParams({
        status,
        ref: orderRef,
        demo: "1",
      });
      router.push(`/checkout?${qs.toString()}`);
    }, 900);
  };

  const handlePay = (e: FormEvent) => {
    e.preventDefault();
    simulateResult("success");
  };

  return (
    <div className="mx-auto max-w-lg py-10 px-4">
      <div className="mb-4 flex items-center justify-between text-xs text-[#9CA3AF]">
        <button
          type="button"
          disabled={processing}
          onClick={() => simulateResult("cancelled")}
          className="inline-flex items-center gap-1.5 hover:text-[#E5E7EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Cancel & return to Max Jewels
        </button>
        <span className="border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-amber-200">
          MVP Demo Mode
        </span>
      </div>

      {/* Yoco-styled Hosted Checkout Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#00A3FF] text-xs font-black tracking-tight text-white">
              Y
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">Yoco Checkout</p>
              <p className="text-[11px] text-slate-500">Max Jewels · Kimberley</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold tabular-nums text-slate-900">
              {formatZar(amountCents)}
            </p>
            <p className="font-mono text-[10px] text-slate-500">{orderRef}</p>
          </div>
        </div>

        {/* Demo notice */}
        <div className="border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-[11px] text-amber-900">
          <strong>Simulated Payment Screen:</strong> No real card will be charged.
          Use the buttons below to preview the customer experience.
        </div>

        <form onSubmit={handlePay} className="space-y-5 p-6">
          <div className="text-xs text-slate-600">
            Paying as <strong className="text-slate-900">{customerName || "Guest"}</strong>{" "}
            ({customerEmail || "demo@maxjewels.co.za"})
          </div>

          {/* Method tabs */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMethod("card")}
              className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors ${
                method === "card"
                  ? "border-[#00A3FF] bg-[#00A3FF]/10 text-[#0074B8]"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <CreditCard className="h-4 w-4" />
              Card Payment
            </button>
            <button
              type="button"
              onClick={() => setMethod("eft")}
              className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors ${
                method === "eft"
                  ? "border-[#00A3FF] bg-[#00A3FF]/10 text-[#0074B8]"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Building2 className="h-4 w-4" />
              Instant EFT
            </button>
          </div>

          {method === "card" ? (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  Card Number (Demo)
                </label>
                <input
                  type="text"
                  readOnly
                  value="4242 •••• •••• 4242"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-700"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Expiry
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="12 / 29"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    CVV
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="123"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-700"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              Select your bank (FNB, Capitec, Standard Bank, Absa, Nedbank) in live
              mode to authorize an Instant EFT payment directly via Yoco.
            </div>
          )}

          <button
            type="submit"
            disabled={processing}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#00A3FF] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#008FE0] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {processing
              ? "Authorizing with Yoco..."
              : `Pay ${formatZar(amountCents)} (Simulate Success)`}
          </button>

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={processing}
              onClick={() => simulateResult("failed")}
              className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
            >
              Simulate Failed Payment
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => simulateResult("cancelled")}
              className="text-xs font-medium text-slate-500 hover:underline disabled:opacity-50"
            >
              Simulate Cancel
            </button>
          </div>
        </form>

        <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50 px-6 py-3 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-[#00A3FF]" />
          Secured by Yoco Online Payments (Demo Preview)
        </div>
      </div>
    </div>
  );
}
