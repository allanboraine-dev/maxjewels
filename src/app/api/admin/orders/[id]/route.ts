import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/supabase/server";
import { canTransitionOrderStatus, orderStatusSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: { status?: unknown };
  try {
    body = (await request.json()) as { status?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsedStatus = orderStatusSchema.safeParse(body.status);
  if (!parsedStatus.success) {
    return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  }

  const { data: existing, error: fetchError } = await admin.supabase
    .from("orders")
    .select("id, status")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (!canTransitionOrderStatus(existing.status, parsedStatus.data)) {
    return NextResponse.json(
      { error: `Cannot transition order from ${existing.status} to ${parsedStatus.data}.` },
      { status: 409 }
    );
  }

  const { data: updated, error: updateError } = await admin.supabase
    .from("orders")
    .update({ status: parsedStatus.data })
    .eq("id", id)
    .select("id, status")
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ order: updated });
}
