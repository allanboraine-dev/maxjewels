import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedAdmin, isDemoAdminSession } from "@/lib/supabase/server";
import { AdminNav } from "@/components/AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await getAuthenticatedAdmin();
  const isDemo = !admin && (await isDemoAdminSession());

  if (!admin && !isDemo) {
    redirect("/admin/login");
  }

  return (
    <div>
      <AdminNav userEmail={admin?.user.email ?? "demo@maxjewels.co.za"} />
      {isDemo ? (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-[11px] text-amber-200">
          <strong>MVP Demo Admin Mode:</strong> Previewing with sample data until
          Supabase keys are added to <code>.env.local</code>.
        </div>
      ) : null}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}
