import crypto from "crypto";
import { NextResponse } from "next/server";
import { checkoutIntentSchema } from "@/lib/validation";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseAdminConfigured, isYocoConfigured } from "@/lib/supabase/config";
import { createYocoCheckout } from "@/lib/yoco";
import { getSiteUrl } from "@/lib/format";
import { SEED_PRODUCTS } from "@/lib/seed-catalog";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = checkoutIntentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  if (!isSupabaseAdminConfigured() || !isYocoConfigured()) {
    // MVP demo mode: compute authoritative total from seed catalog and route
    // to the simulated Yoco hosted checkout screen. No real charge occurs.
    let demoSubtotal = 0;
    for (const requested of parsed.data.items) {
      const sku = requested.sku.toUpperCase();
      let foundPrice: number | null = null;
      for (const p of SEED_PRODUCTS) {
        const match = p.variants.find((v) => v.sku.toUpperCase() === sku);
        if (match) {
          foundPrice = match.price_cents_zar;
          break;
        }
      }
      if (foundPrice === null) {
        return NextResponse.json(
          { error: `SKU ${sku} was not found in the catalog.` },
          { status: 409 }
        );
      }
      demoSubtotal += foundPrice * requested.qty;
    }

    const demoOrderRef = `MJ-DEMO-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const qs = new URLSearchParams({
      ref: demoOrderRef,
      amount: String(demoSubtotal),
      name: parsed.data.customerName,
      email: parsed.data.customerEmail,
    });

    return NextResponse.json({
      orderRef: demoOrderRef,
      subtotalCentsZar: demoSubtotal,
      shippingCentsZar: 0,
      totalCentsZar: demoSubtotal,
      demoMode: true,
      redirectUrl: `/checkout/yoco-demo?${qs.toString()}`,
    });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Database client unavailable." }, { status: 503 });
  }

  const skus = parsed.data.items.map((item) => item.sku.toUpperCase());
  const { data: variants, error: variantError } = await admin
    .from("product_variants")
    .select(
      `
      id, sku, label, price_cents_zar, stock_qty,
      products!inner ( id, title, is_active )
    `
    )
    .in("sku", skus);

  if (variantError || !variants) {
    return NextResponse.json(
      { error: "Unable to verify catalog pricing." },
      { status: 500 }
    );
  }

  type VariantJoin = {
    id: string;
    sku: string;
    label: string;
    price_cents_zar: number;
    stock_qty: number;
    products: { id: string; title: string; is_active: boolean } | { id: string; title: string; is_active: boolean }[];
  };

  const variantMap = new Map<string, VariantJoin>();
  for (const v of variants as unknown as VariantJoin[]) {
    variantMap.set(v.sku.toUpperCase(), v);
  }

  let subtotalCentsZar = 0;
  const orderItemsToInsert: Array<{
    variant_id: string;
    sku: string;
    product_title: string;
    variant_label: string;
    unit_price_cents_zar: number;
    qty: number;
    line_total_cents_zar: number;
  }> = [];

  for (const requested of parsed.data.items) {
    const sku = requested.sku.toUpperCase();
    const record = variantMap.get(sku);
    const prod = record
      ? Array.isArray(record.products)
        ? record.products[0]
        : record.products
      : null;

    if (!record || !prod || !prod.is_active) {
      return NextResponse.json(
        { error: `SKU ${sku} is no longer available.` },
        { status: 409 }
      );
    }

    if (record.stock_qty < requested.qty) {
      return NextResponse.json(
        {
          error: `Only ${record.stock_qty} unit(s) left in stock for ${prod.title} (${record.label}).`,
        },
        { status: 409 }
      );
    }

    const lineTotal = record.price_cents_zar * requested.qty;
    subtotalCentsZar += lineTotal;
    orderItemsToInsert.push({
      variant_id: record.id,
      sku: record.sku,
      product_title: prod.title,
      variant_label: record.label,
      unit_price_cents_zar: record.price_cents_zar,
      qty: requested.qty,
      line_total_cents_zar: lineTotal,
    });
  }

  const orderRef = `MJ-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const shippingCentsZar = 0;
  const totalCentsZar = subtotalCentsZar + shippingCentsZar;

  const { data: order, error: orderError } = await admin
    .from("orders")
    .insert({
      order_ref: orderRef,
      customer_name: parsed.data.customerName,
      customer_phone: parsed.data.customerPhone,
      customer_email: parsed.data.customerEmail,
      subtotal_cents_zar: subtotalCentsZar,
      shipping_cents_zar: shippingCentsZar,
      total_cents_zar: totalCentsZar,
      status: "pending",
    })
    .select("id, order_ref")
    .single();

  if (orderError || !order) {
    return NextResponse.json({ error: "Failed to create pending order." }, { status: 500 });
  }

  const { error: itemsError } = await admin.from("order_items").insert(
    orderItemsToInsert.map((item) => ({
      order_id: order.id,
      ...item,
    }))
  );

  if (itemsError) {
    await admin.from("orders").delete().eq("id", order.id);
    return NextResponse.json({ error: "Failed to store order line items." }, { status: 500 });
  }

  const siteUrl = getSiteUrl();
  try {
    const checkout = await createYocoCheckout({
      amountCentsZar: subtotalCentsZar,
      orderRef,
      customerEmail: parsed.data.customerEmail,
      successUrl: `${siteUrl}/checkout?status=success&ref=${encodeURIComponent(orderRef)}`,
      cancelUrl: `${siteUrl}/checkout?status=cancelled&ref=${encodeURIComponent(orderRef)}`,
      failureUrl: `${siteUrl}/checkout?status=failed&ref=${encodeURIComponent(orderRef)}`,
    });

    await admin
      .from("orders")
      .update({
        yoco_checkout_id: checkout.id,
        yoco_payment_id: checkout.id,
      })
      .eq("id", order.id);

    return NextResponse.json({
      orderRef,
      subtotalCentsZar,
      shippingCentsZar,
      totalCentsZar,
      redirectUrl: checkout.redirectUrl,
    });
  } catch (err) {
    await admin.from("orders").update({ status: "failed" }).eq("id", order.id);
    const message = err instanceof Error ? err.message : "Payment provider error.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
