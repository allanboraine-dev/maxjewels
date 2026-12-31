import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  TrendingUp,
  ShoppingBag,
  Layers,
  CheckCircle2,
  Gem,
  ArrowRight,
  PackageX,
} from "lucide-react";
import { getAuthenticatedAdmin, isDemoAdminSession } from "@/lib/supabase/server";
import { getActiveProducts } from "@/lib/catalog";
import { formatZar } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

export const metadata: Metadata = {
  title: "Admin Analytics",
};

export const dynamic = "force-dynamic";

const FULFILLED_STATUSES = new Set<string>(["paid", "packed", "shipped", "delivered"]);

const STATUS_META: Array<{ status: OrderStatus; label: string; barClass: string }> = [
  { status: "delivered", label: "Delivered", barClass: "bg-emerald-400" },
  { status: "shipped", label: "Shipped", barClass: "bg-[#D4AF37]" },
  { status: "packed", label: "Packed", barClass: "bg-[#A06844]" },
  { status: "paid", label: "Paid", barClass: "bg-[#D6CCB4]" },
  { status: "pending", label: "Pending", barClass: "bg-[#6E5A45]" },
  { status: "failed", label: "Failed", barClass: "bg-red-400/80" },
  { status: "refunded", label: "Refunded", barClass: "bg-amber-400/80" },
  { status: "cancelled", label: "Cancelled", barClass: "bg-zinc-500" },
];

export default async function AdminAnalyticsPage() {
  const [admin, products] = await Promise.all([
    getAuthenticatedAdmin(),
    getActiveProducts(),
  ]);

  let orderRows: Array<{
    status: string;
    subtotal_cents_zar: number;
    total_cents_zar?: number | null;
    created_at?: string;
  }> = [];

  if (admin) {
    const { data } = await admin.supabase
      .from("orders")
      .select("status, subtotal_cents_zar, total_cents_zar, created_at");
    orderRows = data ?? [];
  } else if (await isDemoAdminSession()) {
    orderRows = [
      { status: "paid", subtotal_cents_zar: 245000, total_cents_zar: 245000 },
      { status: "packed", subtotal_cents_zar: 470000, total_cents_zar: 470000 },
      { status: "shipped", subtotal_cents_zar: 175000, total_cents_zar: 175000 },
      { status: "delivered", subtotal_cents_zar: 315000, total_cents_zar: 315000 },
      { status: "pending", subtotal_cents_zar: 295000, total_cents_zar: 295000 },
      { status: "refunded", subtotal_cents_zar: 129000, total_cents_zar: 129000 },
    ];
  }

  const paidOrders = orderRows.filter((o) => FULFILLED_STATUSES.has(o.status));
  const pendingOrders = orderRows.filter((o) => o.status === "pending");
  const refundedOrders = orderRows.filter((o) => o.status === "refunded");

  const revenueCents = paidOrders.reduce(
    (acc, o) => acc + (o.total_cents_zar || o.subtotal_cents_zar),
    0
  );
  const pendingValueCents = pendingOrders.reduce(
    (acc, o) => acc + (o.total_cents_zar || o.subtotal_cents_zar),
    0
  );
  const refundedValueCents = refundedOrders.reduce(
    (acc, o) => acc + (o.total_cents_zar || o.subtotal_cents_zar),
    0
  );

  const totalOrdersCount = orderRows.length;
  const aovCents =
    paidOrders.length > 0 ? Math.round(revenueCents / paidOrders.length) : 0;
  const paidRatePct =
    totalOrdersCount > 0 ? Math.round((paidOrders.length / totalOrdersCount) * 100) : 0;
  const refundRatePct =
    paidOrders.length + refundedOrders.length > 0
      ? Math.round(
          (refundedOrders.length / (paidOrders.length + refundedOrders.length)) * 100
        )
      : 0;

  // Order status counts
  const statusCounts = new Map<string, number>();
  for (const row of orderRows) {
    statusCounts.set(row.status, (statusCounts.get(row.status) ?? 0) + 1);
  }

  // Catalog & Inventory aggregations
  const categoryStats = new Map<
    string,
    { skuCount: number; totalUnits: number; valueCents: number }
  >();
  const finishStats = new Map<string, { skuCount: number; totalUnits: number }>();

  let totalInventoryValueCents = 0;
  let totalStockUnits = 0;
  let totalSkuCount = 0;
  let outOfStockCount = 0;
  let priceSumCents = 0;

  const lowStockQueue: Array<{
    sku: string;
    title: string;
    label: string;
    stockQty: number;
    priceCents: number;
  }> = [];

  const allSkus: Array<{
    sku: string;
    title: string;
    label: string;
    finish: string;
    priceCents: number;
    stockQty: number;
    stockValueCents: number;
  }> = [];

  for (const product of products) {
    const catName = product.category?.name ?? "Uncategorized";
    const finishName = product.finish || "Unfinished";
    const cat = categoryStats.get(catName) ?? {
      skuCount: 0,
      totalUnits: 0,
      valueCents: 0,
    };
    const fin = finishStats.get(finishName) ?? { skuCount: 0, totalUnits: 0 };

    for (const v of product.variants) {
      totalSkuCount++;
      totalStockUnits += v.stock_qty;
      const valueCents = v.price_cents_zar * v.stock_qty;
      totalInventoryValueCents += valueCents;
      priceSumCents += v.price_cents_zar;

      cat.skuCount += 1;
      cat.totalUnits += v.stock_qty;
      cat.valueCents += valueCents;

      fin.skuCount += 1;
      fin.totalUnits += v.stock_qty;

      if (v.stock_qty === 0) outOfStockCount++;
      if (v.stock_qty <= 3) {
        lowStockQueue.push({
          sku: v.sku,
          title: product.title,
          label: v.label,
          stockQty: v.stock_qty,
          priceCents: v.price_cents_zar,
        });
      }

      allSkus.push({
        sku: v.sku,
        title: product.title,
        label: v.label,
        finish: finishName,
        priceCents: v.price_cents_zar,
        stockQty: v.stock_qty,
        stockValueCents: valueCents,
      });
    }

    categoryStats.set(catName, cat);
    finishStats.set(finishName, fin);
  }

  const avgUnitPriceCents =
    totalSkuCount > 0 ? Math.round(priceSumCents / totalSkuCount) : 0;
  const maxCategoryValue = Math.max(
    1,
    ...Array.from(categoryStats.values()).map((c) => c.valueCents)
  );
  const categoryEntries = Array.from(categoryStats.entries()).sort(
    (a, b) => b[1].valueCents - a[1].valueCents
  );
  const finishEntries = Array.from(finishStats.entries()).sort(
    (a, b) => b[1].skuCount - a[1].skuCount
  );
  const topValueSkus = [...allSkus]
    .sort((a, b) => b.stockValueCents - a.stockValueCents)
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline pb-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.26em] text-cane">
            Executive Overview · Kimberley Atelier
          </p>
          <h1 className="mt-1 font-display text-4xl text-[#E5E7EB]">
            Store Analytics & Inventory Health
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/orders"
            className="btn-outline inline-flex items-center gap-1.5 px-4 py-2 text-[11px] uppercase tracking-[0.16em]"
          >
            View Orders
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/admin"
            className="btn-cognac inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em]"
          >
            Manage Stock
          </Link>
        </div>
      </div>

      {/* Primary KPI Strip (6 indicators) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="border hairline bg-[#13161D] p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#9CA3AF]">
              Fulfilled Revenue (ZAR)
            </p>
            <TrendingUp className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="mt-2 font-display text-3xl tabular-nums text-[#D4AF37]">
            {formatZar(revenueCents)}
          </p>
          <p className="mt-1 text-[11px] text-[#9CA3AF]">
            {paidOrders.length} paid/in-fulfillment · Pending{" "}
            <span className="text-cane">{formatZar(pendingValueCents)}</span>
          </p>
        </div>

        <div className="border hairline bg-[#13161D] p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#9CA3AF]">
              Average Order Value
            </p>
            <ShoppingBag className="h-4 w-4 text-rattan" />
          </div>
          <p className="mt-2 font-display text-3xl tabular-nums text-[#E5E7EB]">
            {formatZar(aovCents)}
          </p>
          <p className="mt-1 text-[11px] text-[#9CA3AF]">
            Avg catalog SKU price:{" "}
            <span className="text-cane">{formatZar(avgUnitPriceCents)}</span>
          </p>
        </div>

        <div className="border hairline bg-[#13161D] p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#9CA3AF]">
              Order Completion Rate
            </p>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-3xl tabular-nums text-[#E5E7EB]">
            {paidRatePct}%
          </p>
          <p className="mt-1 text-[11px] text-[#9CA3AF]">
            {totalOrdersCount} total orders · Refund rate{" "}
            <span className={refundRatePct > 10 ? "text-amber-300" : "text-cane"}>
              {refundRatePct}%
            </span>{" "}
            ({formatZar(refundedValueCents)})
          </p>
        </div>

        <div className="border border-rattan bg-[#13161D] p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.22em] text-rattan">
              Retail Inventory Value
            </p>
            <Gem className="h-4 w-4 text-cognac" />
          </div>
          <p className="mt-2 font-display text-3xl tabular-nums text-cane">
            {formatZar(totalInventoryValueCents)}
          </p>
          <p className="mt-1 text-[11px] text-[#9CA3AF]">
            {totalStockUnits} total units across {totalSkuCount} active SKUs
          </p>
        </div>

        <div className="border hairline bg-[#13161D] p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#9CA3AF]">
              Active Catalog Depth
            </p>
            <Layers className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="mt-2 font-display text-3xl tabular-nums text-[#E5E7EB]">
            {products.length} pieces
          </p>
          <p className="mt-1 text-[11px] text-[#9CA3AF]">
            {totalSkuCount} variants · {finishEntries.length} finishes
          </p>
        </div>

        <div className="surface-espresso border p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.22em] text-cane">
              Stock Risk Alerts
            </p>
            {outOfStockCount > 0 ? (
              <PackageX className="h-4 w-4 text-red-300" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-300" />
            )}
          </div>
          <p className="mt-2 font-display text-3xl tabular-nums text-[#E5E7EB]">
            {lowStockQueue.length} low
          </p>
          <p className="mt-1 text-[11px] text-cane/80">
            {outOfStockCount} out of stock · Threshold: ≤ 3 units
          </p>
        </div>
      </div>

      {/* Middle Row: Fulfillment Funnel + Category Value Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border hairline bg-[#13161D] p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-[#E5E7EB]">
              Order Status Breakdown
            </h2>
            <span className="badge-rattan px-2.5 py-0.5 text-[10px] uppercase tracking-[0.16em]">
              {totalOrdersCount} Orders
            </span>
          </div>
          <div className="mt-5 space-y-3.5">
            {STATUS_META.map((item) => {
              const count = statusCounts.get(item.status) ?? 0;
              const pct =
                totalOrdersCount > 0 ? Math.round((count / totalOrdersCount) * 100) : 0;
              return (
                <div key={item.status}>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#E5E7EB]">{item.label}</span>
                    <span className="tabular-nums text-[#9CA3AF]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full bg-[#0B0C10]">
                    <div
                      className={`h-2 transition-all ${item.barClass}`}
                      style={{ width: `${Math.max(pct, count > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border hairline bg-[#13161D] p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-[#E5E7EB]">
              Inventory Value by Category
            </h2>
            <span className="text-[10px] uppercase tracking-[0.16em] text-rattan">
              Retail ZAR
            </span>
          </div>
          <div className="mt-5 space-y-5">
            {categoryEntries.map(([name, stats]) => {
              const valuePct = Math.round((stats.valueCents / maxCategoryValue) * 100);
              const skuPct =
                totalSkuCount > 0 ? Math.round((stats.skuCount / totalSkuCount) * 100) : 0;
              return (
                <div key={name}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <div>
                      <span className="font-medium text-[#E5E7EB]">{name}</span>
                      <span className="ml-2 text-[11px] text-[#9CA3AF]">
                        {stats.skuCount} SKUs ({skuPct}%) · {stats.totalUnits} units
                      </span>
                    </div>
                    <span className="tabular-nums text-[#D4AF37]">
                      {formatZar(stats.valueCents)}
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full bg-[#0B0C10]">
                    <div
                      className="h-2.5 bg-gradient-to-r from-[#A06844] to-[#D4AF37]"
                      style={{ width: `${valuePct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Finish / Metal Mix */}
          <div className="mt-7 border-t hairline pt-5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-rattan">
              Finish / Metal Mix
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {finishEntries.map(([finish, stats]) => (
                <div key={finish} className="border hairline bg-[#0B0C10]/60 p-3">
                  <p className="text-xs font-medium text-cane">{finish}</p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-[#9CA3AF]">
                    {stats.skuCount} SKUs · {stats.totalUnits} units
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row: Top-Value SKUs + Low-Stock Restock Queue */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="overflow-x-auto border hairline bg-[#13161D] lg:col-span-7">
          <div className="border-b hairline px-6 py-4">
            <h2 className="font-display text-2xl text-[#E5E7EB]">
              Top Stock Value SKUs
            </h2>
          </div>
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="border-b hairline bg-[#0B0C10]/60 text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]">
              <tr>
                <th className="px-4 py-3">Piece</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Unit Price</th>
                <th className="px-4 py-3">Units</th>
                <th className="px-4 py-3 text-right">Stock Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {topValueSkus.map((item) => (
                <tr key={item.sku} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <p className="text-[#E5E7EB]">{item.title}</p>
                    <p className="text-[10px] text-[#9CA3AF]">
                      {item.finish} · {item.label}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-cane">{item.sku}</td>
                  <td className="px-4 py-3 tabular-nums text-[#9CA3AF]">
                    {formatZar(item.priceCents)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#E5E7EB]">
                    {item.stockQty}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#D4AF37]">
                    {formatZar(item.stockValueCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="border border-rattan bg-[#13161D] p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-display text-2xl text-[#E5E7EB]">
            <AlertTriangle className="h-5 w-5 text-cognac" />
            Low-Stock Restock Queue
          </h2>
          {lowStockQueue.length === 0 ? (
            <p className="mt-4 text-xs text-[#9CA3AF]">
              All SKUs are comfortably stocked above 3 units.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-white/5 text-xs">
              {lowStockQueue
                .sort((a, b) => a.stockQty - b.stockQty)
                .map((item) => (
                  <li
                    key={item.sku}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-[#E5E7EB]">{item.title}</p>
                      <p className="text-[11px] text-[#9CA3AF]">
                        {item.label} ·{" "}
                        <span className="font-mono text-cane">{item.sku}</span>
                      </p>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] ${
                        item.stockQty === 0
                          ? "bg-red-500/20 text-red-300"
                          : item.stockQty === 1
                            ? "bg-cognac/30 text-cane"
                            : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {item.stockQty === 0 ? "Sold Out" : `${item.stockQty} left`}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
