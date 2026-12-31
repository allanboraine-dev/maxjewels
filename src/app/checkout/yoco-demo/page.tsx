import type { Metadata } from "next";
import { YocoDemoClient } from "@/components/YocoDemoClient";

export const metadata: Metadata = {
  title: "Yoco Payment Preview (Demo)",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function YocoDemoPage({
  searchParams,
}: {
  searchParams: Promise<{
    ref?: string;
    amount?: string;
    name?: string;
    email?: string;
  }>;
}) {
  const params = await searchParams;
  const amountCents = Number(params.amount);
  return (
    <YocoDemoClient
      orderRef={params.ref || "MJ-DEMO-PREVIEW"}
      amountCents={Number.isFinite(amountCents) && amountCents > 0 ? amountCents : 245000}
      customerName={params.name || "Demo Customer"}
      customerEmail={params.email || "demo@maxjewels.co.za"}
    />
  );
}
