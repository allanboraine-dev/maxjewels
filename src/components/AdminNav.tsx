"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Package, Upload, ShoppingCart, BarChart3, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const LINKS = [
  { href: "/admin", label: "Catalog", icon: Package },
  { href: "/admin/csv", label: "CSV Import", icon: Upload },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

export function AdminNav({ userEmail }: { userEmail: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      await fetch("/api/admin/demo-session", { method: "DELETE" });
      try {
        const supabase = createClient();
        await supabase.auth.signOut();
      } catch {
        // Supabase not configured in demo mode
      }
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  };

  return (
    <div className="border-b hairline bg-[#13161D]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
          {LINKS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs uppercase tracking-[0.16em] transition-colors ${
                  active
                    ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]"
                    : "border-transparent text-[#9CA3AF] hover:text-[#E5E7EB]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden text-[11px] text-[#9CA3AF] md:inline">
            {userEmail}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#9CA3AF] hover:text-[#D4AF37]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
