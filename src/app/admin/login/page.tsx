import type { Metadata } from "next";
import { AdminLoginClient } from "@/components/AdminLoginClient";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  return <AdminLoginClient configured={isSupabaseConfigured()} />;
}
