"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/types";
import { buildWhatsappOrderUrl, formatZar } from "@/lib/format";
import { getAllowedOrderTransitions } from "@/lib/validation";

const ALL_STATUSES: OrderStatus[] = [
  "pending",
  "paid",
  "packed",
  "shipped",
  "delivered",
  "failed",
  "refunded",
  "cancelled",
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-zinc-500/20 text-zinc-300 border-zinc-500/30",
  paid: "bg-[#D4AF37]/20 text-[#E6C96C] border-[#D4AF37]/40",
  packed: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  shipped: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  delivered: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  failed: "bg-red-500/15 text-red-300 border-red-500/30",
  refunded: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  cancelled: "bg-zinc-700/30 text-zinc-400 border-zinc-600/30",
};

export function AdminOrdersClient({ orders }: { orders: Order[] }) {
  const router = useRouter();
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleOrders = useMemo(() => {
    if (filterStatus === "all") return orders;
    return orders.filter((o) => o.status === filterStatus);
  }, [orders, filterStatus]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setError(null);
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Status update failed.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while updating order.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#D4AF37]">
            Fulfillment State Machine
          </p>
          <h1 className="mt-1 font-display text-4xl text-[#E5E7EB]">Orders</h1>
        </div>
        <p className="text-xs text-[#9CA3AF]">
          {visibleOrders.length} of {orders.length} order
          {orders.length === 1 ? "" : "s"}
        </p>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterStatus("all")}
          className={`border px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] transition-colors ${
            filterStatus === "all"
              ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]"
              : "hairline text-[#9CA3AF] hover:text-[#E5E7EB]"
          }`}
        >
          All ({orders.length})
        </button>
        {ALL_STATUSES.map((status) => {
          const count = orders.filter((o) => o.status === status).length;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`border px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] transition-colors ${
                filterStatus === status
                  ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]"
                  : "hairline text-[#9CA3AF] hover:text-[#E5E7EB]"
              }`}
            >
              {status} ({count})
            </button>
          );
        })}
      </div>

      {error ? (
        <div className="border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto border hairline bg-[#13161D]">
        <table className="w-full min-w-[860px] text-left text-xs">
          <thead className="border-b hairline bg-[#0B0C10]/60 text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]">
            <tr>
              <th className="px-4 py-3">Order Ref</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Total (ZAR)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Paid / Created</th>
              <th className="px-4 py-3 text-right">Follow-Up</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {visibleOrders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#9CA3AF]">
                  No orders in this status. Verified Yoco checkouts appear here automatically.
                </td>
              </tr>
            ) : (
              visibleOrders.map((order) => {
                const allowed = getAllowedOrderTransitions(order.status) as OrderStatus[];
                const totalCents = order.total_cents_zar ?? order.subtotal_cents_zar;
                return (
                  <tr key={order.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <p className="font-mono text-[#D4AF37]">{order.order_ref}</p>
                      {order.yoco_checkout_id ? (
                        <p className="mt-0.5 font-mono text-[10px] text-[#9CA3AF]">
                          {order.yoco_checkout_id.slice(0, 14)}…
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[#E5E7EB]">{order.customer_name}</p>
                      <p className="text-[11px] text-[#9CA3AF]">
                        {order.customer_email} · {order.customer_phone}
                      </p>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#E5E7EB]">
                      {formatZar(totalCents)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1.5">
                        <span
                          className={`inline-block w-fit border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${STATUS_STYLE[order.status]}`}
                        >
                          {order.status}
                        </span>
                        <select
                          disabled={updatingId === order.id || allowed.length <= 1}
                          value={order.status}
                          onChange={(e) =>
                            void handleStatusChange(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          aria-label={`Update status for ${order.order_ref}`}
                          className="border hairline bg-[#0B0C10] px-2 py-1 text-[11px] text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none disabled:opacity-50"
                        >
                          {allowed.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#9CA3AF]">
                      <p>
                        {order.paid_at
                          ? `Paid ${new Date(order.paid_at).toLocaleDateString("en-ZA")}`
                          : "Unpaid"}
                      </p>
                      <p className="text-[10px]">
                        {new Date(order.created_at).toLocaleDateString("en-ZA")}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={buildWhatsappOrderUrl({
                          customerPhone: order.customer_phone,
                          customerName: order.customer_name,
                          orderRef: order.order_ref,
                          status: order.status,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em]"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[#D4AF37]" />
                        WhatsApp
                      </a>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
