import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";

const DEMO_ADMIN_COOKIE = "mj_demo_admin";

export async function POST() {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Demo admin mode is disabled when Supabase is configured." },
      { status: 403 }
    );
  }

  const res = NextResponse.json({ ok: true, demo: true });
  res.cookies.set(DEMO_ADMIN_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 4, // 4 hours
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(DEMO_ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
