"use client";

import Link from "next/link";
import { ShoppingBag, Menu, X } from "lucide-react";
import { useState } from "react";
import { useCart } from "./CartProvider";

const NAV_LINKS = [
  { href: "/shop", label: "Shop All" },
  { href: "/shop?category=bracelets", label: "Bracelets" },
  { href: "/shop?category=earrings", label: "Earrings" },
  { href: "/shop?category=necklaces", label: "Necklaces" },
];

export function Header() {
  const { totalCount, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b hairline bg-[#0B0C10]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="text-[#E5E7EB] hover:text-[#D4AF37] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link
            href="/"
            className="font-display text-xl font-medium tracking-[0.26em] text-[#E5E7EB] transition-colors hover:text-[#D4AF37]"
          >
            MAX <span className="text-[#D4AF37]">JEWELS</span>
          </Link>
        </div>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-xs uppercase tracking-[0.2em] text-[#9CA3AF] transition-colors hover:text-[#D4AF37]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <Link
            href="/admin"
            className="hidden text-[11px] uppercase tracking-[0.18em] text-[#9CA3AF] transition-colors hover:text-[#E5E7EB] sm:inline-block"
          >
            Admin
          </Link>
          <button
            type="button"
            onClick={openDrawer}
            aria-label="Open shopping bag"
            className="flex items-center gap-2 border border-white/10 px-3 py-1.5 text-xs uppercase tracking-[0.16em] text-[#E5E7EB] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="tabular-nums">{totalCount}</span>
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t hairline bg-[#13161D] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-1 text-xs uppercase tracking-[0.2em] text-[#E5E7EB] hover:text-[#D4AF37]"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="border-t hairline pt-3 text-xs uppercase tracking-[0.2em] text-[#9CA3AF]"
            >
              Admin Portal
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
