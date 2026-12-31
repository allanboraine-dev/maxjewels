"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Category, Product } from "@/lib/types";
import { getLowestPriceCents } from "@/lib/catalog-utils";
import { ProductCard } from "./ProductCard";

interface Props {
  products: Product[];
  categories: Category[];
  initialCategory?: string;
}

export function ShopCatalogClient({
  products,
  categories,
  initialCategory = "all",
}: Props) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedFinish, setSelectedFinish] = useState("all");
  const [maxPriceZar, setMaxPriceZar] = useState<number>(5000);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured");

  const finishes = useMemo(() => {
    const set = new Set(products.map((p) => p.finish));
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== "all" && p.category?.slug !== selectedCategory) {
        return false;
      }
      if (selectedFinish !== "all" && p.finish !== selectedFinish) {
        return false;
      }
      const lowestZar = getLowestPriceCents(p) / 100;
      if (lowestZar > maxPriceZar) {
        return false;
      }
      if (query) {
        const hay = `${p.title} ${p.finish} ${p.description} ${p.variants
          .map((v) => v.sku)
          .join(" ")}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => getLowestPriceCents(a) - getLowestPriceCents(b));
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => getLowestPriceCents(b) - getLowestPriceCents(a));
    }
    return [...list].sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
  }, [products, selectedCategory, selectedFinish, maxPriceZar, search, sortBy]);

  return (
    <div>
      {/* Filter Toolbar */}
      <div className="border hairline bg-[#13161D] p-5">
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4">
            <label
              htmlFor="shop-search"
              className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
            >
              Search by title or SKU
            </label>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#9CA3AF]" />
              <input
                id="shop-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tennis, Medallion, MJ-BR-..."
                className="w-full border hairline bg-[#0B0C10] py-2 pl-9 pr-3 text-sm text-[#E5E7EB] placeholder:text-[#6B7280] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="shop-category"
              className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
            >
              Category
            </label>
            <select
              id="shop-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="mt-2 w-full border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="shop-finish"
              className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
            >
              Finish
            </label>
            <select
              id="shop-finish"
              value={selectedFinish}
              onChange={(e) => setSelectedFinish(e.target.value)}
              className="mt-2 w-full border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="all">All Finishes</option>
              {finishes.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="shop-price"
              className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
            >
              Max Price: R{maxPriceZar.toLocaleString("en-ZA")}
            </label>
            <input
              id="shop-price"
              type="range"
              min={1000}
              max={5000}
              step={250}
              value={maxPriceZar}
              onChange={(e) => setMaxPriceZar(Number(e.target.value))}
              className="mt-3 w-full accent-[#D4AF37]"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="shop-sort"
              className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
            >
              Sort
            </label>
            <select
              id="shop-sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "featured" | "price-asc" | "price-desc")
              }
              className="mt-2 w-full border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      <p className="mt-6 text-xs uppercase tracking-[0.18em] text-[#9CA3AF]">
        Showing <span className="text-[#E5E7EB]">{filtered.length}</span> piece
        {filtered.length === 1 ? "" : "s"}
      </p>

      {filtered.length === 0 ? (
        <div className="mt-8 border hairline bg-[#13161D] p-12 text-center">
          <p className="font-display text-2xl text-[#E5E7EB]">No pieces match your filter</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setSelectedFinish("all");
              setMaxPriceZar(5000);
              setSearch("");
            }}
            className="btn-outline mt-5 px-5 py-2 text-xs uppercase tracking-[0.18em]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
