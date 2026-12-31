import type { Metadata } from "next";
import { getAuthenticatedAdmin, isDemoAdminSession } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";
import { AdminOrdersClient } from "@/components/AdminOrdersClient";

export const metadata: Metadata = {
  title: "Admin Orders",
};

export const dynamic = "force-dynamic";

const DEMO_ORDERS: Order[] = [
  {
    id: "demo-ord-1",
    order_ref: "MJ-2026-A104",
    customer_name: "Thandi Mokoena",
    customer_phone: "082 555 0142",
    customer_email: "thandi@example.co.za",
    subtotal_cents_zar: 245000,
    shipping_cents_zar: 0,
    total_cents_zar: 245000,
    status: "paid",
    yoco_checkout_id: "ch_demo_98ab21cd",
    yoco_payment_id: "p_demo_98ab21cd",
    paid_at: "2026-12-30T10:15:00Z",
    created_at: "2026-12-30T10:12:00Z",
  },
  {
    id: "demo-ord-2",
    order_ref: "MJ-2026-B209",
    customer_name: "Lerato Ndlovu",
    customer_phone: "083 555 0198",
    customer_email: "lerato@example.co.za",
    subtotal_cents_zar: 470000,
    shipping_cents_zar: 0,
    total_cents_zar: 470000,
    status: "packed",
    yoco_checkout_id: "ch_demo_44ef12aa",
    yoco_payment_id: "p_demo_44ef12aa",
    paid_at: "2026-12-29T14:22:00Z",
    created_at: "2026-12-29T14:20:00Z",
  },
  {
    id: "demo-ord-3",
    order_ref: "MJ-2026-C312",
    customer_name: "Chanel van der Merwe",
    customer_phone: "072 555 0164",
    customer_email: "chanel@example.co.za",
    subtotal_cents_zar: 175000,
    shipping_cents_zar: 0,
    total_cents_zar: 175000,
    status: "shipped",
    yoco_checkout_id: "ch_demo_71cc89de",
    yoco_payment_id: "p_demo_71cc89de",
    paid_at: "2026-12-27T09:05:00Z",
    created_at: "2026-12-27T09:02:00Z",
  },
  {
    id: "demo-ord-4",
    order_ref: "MJ-2026-D418",
    customer_name: "Kagiso Botha",
    customer_phone: "084 555 0117",
    customer_email: "kagiso@example.co.za",
    subtotal_cents_zar: 295000,
    shipping_cents_zar: 0,
    total_cents_zar: 295000,
    status: "pending",
    yoco_checkout_id: null,
    yoco_payment_id: null,
    paid_at: null,
    created_at: "2026-12-31T08:40:00Z",
  },
];

export default async function AdminOrdersPage() {
  const admin = await getAuthenticatedAdmin();
  let orders: Order[] = [];

  if (admin) {
    const { data } = await admin.supabase
      .from("orders")
      .select(
        "id, order_ref, customer_name, customer_phone, customer_email, subtotal_cents_zar, shipping_cents_zar, total_cents_zar, status, yoco_checkout_id, yoco_payment_id, paid_at, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(100);
    orders = (data as Order[] | null) ?? [];
  } else if (await isDemoAdminSession()) {
    orders = DEMO_ORDERS;
  }

  return <AdminOrdersClient orders={orders} />;
}
