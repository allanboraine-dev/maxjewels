import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/supabase/server";
import { productUpsertSchema, variantUpsertSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: { product?: unknown; variant?: unknown };
  try {
    payload = (await request.json()) as { product?: unknown; variant?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (payload.product) {
    const parsedProduct = productUpsertSchema.safeParse(payload.product);
    if (!parsedProduct.success) {
      return NextResponse.json(
        { error: "Invalid product data", details: parsedProduct.error.flatten() },
        { status: 400 }
      );
    }

    const { data, error } = await admin.supabase
      .from("products")
      .upsert(parsedProduct.data, { onConflict: "slug" })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ product: data });
  }

  if (payload.variant) {
    const parsedVariant = variantUpsertSchema.safeParse(payload.variant);
    if (!parsedVariant.success) {
      return NextResponse.json(
        { error: "Invalid variant data", details: parsedVariant.error.flatten() },
        { status: 400 }
      );
    }

    const { data, error } = await admin.supabase
      .from("product_variants")
      .upsert(parsedVariant.data, { onConflict: "sku" })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ variant: data });
  }

  return NextResponse.json({ error: "Specify product or variant payload." }, { status: 400 });
}

export async function DELETE(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  const variantId = searchParams.get("variantId");

  if (variantId) {
    const { error } = await admin.supabase
      .from("product_variants")
      .delete()
      .eq("id", variantId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ deleted: variantId });
  }

  if (productId) {
    const { error } = await admin.supabase.from("products").delete().eq("id", productId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ deleted: productId });
  }

  return NextResponse.json({ error: "Missing productId or variantId." }, { status: 400 });
}
