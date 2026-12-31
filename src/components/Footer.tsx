"use client";

import Link from "next/link";
import { writeConsent } from "@/lib/analytics";

export function Footer() {
  const waNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "27820000000").replace(
    /\D/g,
    ""
  );

  return (
    <footer className="border-t hairline bg-[#0B0C10]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-display text-2xl tracking-[0.24em] text-[#E5E7EB]">
              MAX <span className="text-[#D4AF37]">JEWELS</span>
            </p>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#9CA3AF]">
              Sculptural fine jewelry curated in Kimberley, South Africa. Secure
              online checkout via Yoco and personal concierge assistance on WhatsApp.
            </p>
          </div>

          <div>
            <h3 className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
              Collections
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[#9CA3AF]">
              <li>
                <Link href="/shop?category=bracelets" className="hover:text-[#E5E7EB]">
                  Bracelets
                </Link>
              </li>
              <li>
                <Link href="/shop?category=earrings" className="hover:text-[#E5E7EB]">
                  Earrings
                </Link>
              </li>
              <li>
                <Link href="/shop?category=necklaces" className="hover:text-[#E5E7EB]">
                  Necklaces
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-[#E5E7EB]">
                  View All Pieces
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
              Concierge & Feeds
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[#9CA3AF]">
              <li>
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#E5E7EB]"
                >
                  WhatsApp Concierge
                </a>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-[#E5E7EB]">
                  Checkout
                </Link>
              </li>
              <li>
                <Link href="/api/feeds/meta.csv" className="hover:text-[#E5E7EB]">
                  Meta Catalog Feed
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => writeConsent("accepted")}
                  className="hover:text-[#E5E7EB]"
                >
                  Manage Cookie Consent
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t hairline pt-6 text-[11px] text-[#9CA3AF] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Max Jewels. Crafted for Kimberley & beyond.</p>
          <p>Built by Boraine Tech (Pty) Ltd</p>
        </div>
      </div>
    </footer>
  );
}
