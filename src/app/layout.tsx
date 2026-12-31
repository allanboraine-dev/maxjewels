import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { ConsentBanner } from "@/components/ConsentBanner";
import { getSiteUrl } from "@/lib/format";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Max Jewels — Fine Jewelry Atelier | Kimberley",
    template: "%s | Max Jewels",
  },
  description:
    "Curated dark-luxury bracelets, earrings, and necklaces in 18k gold vermeil, sterling silver, and rose gold. Secure Yoco checkout across South Africa.",
  openGraph: {
    type: "website",
    locale: "en_ZA",
    siteName: "Max Jewels",
    title: "Max Jewels — Fine Jewelry Atelier",
    description:
      "Editorial fine jewelry crafted for Kimberley and delivered insured across South Africa.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-ZA">
      <body className="flex min-h-screen flex-col bg-[#0B0C10] text-[#E5E7EB]">
        <CartProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <ConsentBanner />
        </CartProvider>
      </body>
    </html>
  );
}
