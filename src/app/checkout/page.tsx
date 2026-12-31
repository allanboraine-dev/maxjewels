import type { Metadata } from "next";
import { CheckoutClient } from "@/components/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Max Jewels order securely with Yoco Online Payments.",
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ref?: string; demo?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <CheckoutClient
        statusParam={params.status}
        orderRefParam={params.ref}
        isDemo={params.demo === "1"}
      />
    </div>
  );
}
