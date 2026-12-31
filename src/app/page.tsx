import Link from "next/link";
import { ArrowRight, ShieldCheck, MessageCircle, Sparkles } from "lucide-react";
import { getCategories, getFeaturedProducts } from "@/lib/catalog";
import { getPrimaryImage } from "@/lib/catalog-utils";
import { JewelryImage } from "@/components/JewelryImage";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

const CATEGORY_COPY: Record<string, { subtitle: string; image: string }> = {
  bracelets: {
    subtitle: "Tennis links, hinged cuffs & liquid herringbone",
    image: "/images/bracelet-tennis.jpg",
  },
  earrings: {
    subtitle: "Baguette drops, pavé huggies & sculpted studs",
    image: "/images/earring-drop.jpg",
  },
  necklaces: {
    subtitle: "Heirloom medallions, bezels & evening lariats",
    image: "/images/necklace-medallion.jpg",
  },
};

export default async function HomePage() {
  const [categories, featured] = await Promise.all([
    getCategories(),
    getFeaturedProducts(),
  ]);

  const socialPieces = featured.slice(0, 4);

  return (
    <div>
      {/* Editorial Hero */}
      <section className="border-b hairline bg-[#0B0C10]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#D4AF37]">
              Kimberley Atelier · New Collection
            </p>
            <h1 className="mt-5 font-display text-5xl font-normal leading-[1.08] tracking-[0.04em] text-[#E5E7EB] sm:text-6xl lg:text-7xl">
              Quiet Radiance,{" "}
              <span className="italic text-[#D4AF37]">Forged in Light.</span>
            </h1>
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-[#9CA3AF]">
              Precision-finished bracelets, earrings, and necklaces designed for
              effortless day-to-evening poise. Checkout securely via Yoco or
              consult our Kimberley concierge directly on WhatsApp.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/shop"
                className="btn-gold inline-flex items-center gap-2 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.22em]"
              >
                Shop Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/shop?category=necklaces"
                className="btn-outline px-7 py-3.5 text-xs uppercase tracking-[0.22em]"
              >
                Signature Necklaces
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-3 gap-6 border-t hairline pt-6">
              <div>
                <Sparkles className="h-4 w-4 text-[#D4AF37]" />
                <p className="mt-2 text-xs font-medium text-[#E5E7EB]">18k Vermeil</p>
                <p className="text-[11px] text-[#9CA3AF]">Hypoallergenic finishes</p>
              </div>
              <div>
                <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
                <p className="mt-2 text-xs font-medium text-[#E5E7EB]">Yoco Secured</p>
                <p className="text-[11px] text-[#9CA3AF]">Verified ZAR payments</p>
              </div>
              <div>
                <MessageCircle className="h-4 w-4 text-[#D4AF37]" />
                <p className="mt-2 text-xs font-medium text-[#E5E7EB]">WhatsApp Desk</p>
                <p className="text-[11px] text-[#9CA3AF]">Personal sizing help</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="border hairline bg-[#13161D] p-3">
              <JewelryImage
                src="/images/hero-editorial.jpg"
                alt="Max Jewels Atelier Edition medallion necklace"
                aspect="portrait"
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Category Entry Cards */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between border-b hairline pb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#D4AF37]">
              Curated Silos
            </p>
            <h2 className="mt-2 font-display text-3xl tracking-[0.06em] text-[#E5E7EB] sm:text-4xl">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs uppercase tracking-[0.2em] text-[#9CA3AF] hover:text-[#D4AF37]"
          >
            View All →
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {categories.map((cat) => {
            const copy = CATEGORY_COPY[cat.slug] ?? {
              subtitle: "Curated fine pieces",
              image: "/images/placeholder-jewelry.svg",
            };
            return (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                className="group relative overflow-hidden border hairline bg-[#13161D]"
              >
                <JewelryImage
                  src={copy.image}
                  alt={`${cat.name} collection`}
                  aspect="portrait"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  imgClassName="transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10]/95 via-[#0B0C10]/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <h3 className="font-display text-2xl tracking-[0.1em] text-[#E5E7EB] group-hover:text-[#D4AF37]">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#9CA3AF]">{copy.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Pieces */}
      <section className="border-y hairline bg-[#13161D]/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between border-b hairline pb-5">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#D4AF37]">
                Signature Edit
              </p>
              <h2 className="mt-2 font-display text-3xl tracking-[0.06em] text-[#E5E7EB] sm:text-4xl">
                Featured Pieces
              </h2>
            </div>
            <Link
              href="/shop?sort=featured"
              className="text-xs uppercase tracking-[0.2em] text-[#9CA3AF] hover:text-[#D4AF37]"
            >
              Explore Edit →
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Shoppable Social Grid */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#D4AF37]">
            @maxjewels.sa
          </p>
          <h2 className="mt-2 font-display text-3xl tracking-[0.06em] text-[#E5E7EB] sm:text-4xl">
            Styled in the Moment
          </h2>
          <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#9CA3AF]">
            Tap any look to inspect finishes, check real-time stock, or message
            our concierge directly.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {socialPieces.map((piece) => (
            <Link
              key={piece.id}
              href={`/products/${piece.slug}`}
              className="group relative overflow-hidden border hairline bg-[#13161D]"
            >
              <JewelryImage
                src={getPrimaryImage(piece)}
                alt={piece.title}
                aspect="square"
                sizes="(max-width: 1024px) 50vw, 25vw"
                imgClassName="transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#0B0C10]/90 via-transparent to-transparent p-4 opacity-90 transition-opacity group-hover:opacity-100">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37]">
                  Shop Look
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#E5E7EB]">
                  {piece.title}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
