import { NextResponse } from "next/server";
import { verifyYocoWebhookSignature } from "@/lib/yoco";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { canTransitionOrderStatus } from "@/lib/validation";

export const runtime = "nodejs";

interface YocoWebhookEvent {
  id?: string;
  type?: string;
  payload?: {
    id?: string;
    status?: string;
    metadata?: {
      orderRef?: string;
      checkoutId?: string;
    };
  };
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const webhookId = request.headers.get("webhook-id");
  const webhookTimestamp = request.headers.get("webhook-timestamp");
  const webhookSignature = request.headers.get("webhook-signature");

  const valid = verifyYocoWebhookSignature({
    rawBody,
    webhookId,
    webhookTimestamp,
    webhookSignature,
  });

  if (!valid) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let event: YocoWebhookEvent;
  try {
    event = JSON.parse(rawBody) as YocoWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Malformed webhook JSON." }, { status: 400 });
  }

  const eventId = webhookId || event.id;
  const eventType = event.type || "unknown";
  const orderRef = event.payload?.metadata?.orderRef;
  const checkoutId = event.payload?.metadata?.checkoutId;
  const paymentId = event.payload?.id ?? event.id ?? null;

  if (!eventId) {
    return NextResponse.json({ error: "Missing webhook event ID." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  // Locate order by order_ref first, then yoco_checkout_id
  let orderQuery = admin
    .from("orders")
    .select("id, order_ref, status")
    .limit(1);

  if (orderRef) {
    orderQuery = orderQuery.eq("order_ref", orderRef);
  } else if (checkoutId) {
    orderQuery = orderQuery.eq("yoco_checkout_id", checkoutId);
  } else {
    return NextResponse.json({ ok: true, ignored: true, reason: "missing_order_ref" });
  }

  const { data: existingOrder, error: orderFetchError } = await orderQuery.maybeSingle();
  if (orderFetchError) {
    return NextResponse.json({ error: orderFetchError.message }, { status: 500 });
  }
  if (!existingOrder) {
    return NextResponse.json({ ok: true, ignored: true, reason: "order_not_found" });
  }

  if (eventType === "payment.succeeded") {
    const { data, error } = await admin.rpc("confirm_order_payment_event", {
      p_order_id: existingOrder.id,
      p_yoco_payment_id: paymentId,
      p_event_id: eventId,
      p_event_type: eventType,
      p_payload: event,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message, code: "STOCK_OR_CONFIRM_ERROR" },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true, result: data });
  }

  // Idempotency check for non-success events
  const { data: seenEvent } = await admin
    .from("payment_events")
    .select("id")
    .eq("event_id", eventId)
    .maybeSingle();

  if (seenEvent) {
    return NextResponse.json({ ok: true, idempotent: true, eventId });
  }

  await admin.from("payment_events").insert({
    provider: "yoco",
    event_id: eventId,
    event_type: eventType,
    order_id: existingOrder.id,
    payload: event,
  });

  const targetStatus =
    eventType === "payment.failed"
      ? "failed"
      : eventType === "refund.succeeded"
        ? "refunded"
        : eventType === "payment.cancelled"
          ? "cancelled"
          : null;

  if (!targetStatus) {
    return NextResponse.json({ ok: true, ignored: true, eventType });
  }

  if (!canTransitionOrderStatus(existingOrder.status, targetStatus)) {
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: `transition_${existingOrder.status}_to_${targetStatus}_disallowed`,
    });
  }

  await admin
    .from("orders")
    .update({
      status: targetStatus,
      ...(paymentId ? { yoco_payment_id: paymentId } : {}),
    })
    .eq("id", existingOrder.id);

  return NextResponse.json({
    ok: true,
    orderRef: existingOrder.order_ref,
    status: targetStatus,
  });
}
