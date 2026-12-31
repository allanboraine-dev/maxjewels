"use client";

import { useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, UploadCloud, Trash2 } from "lucide-react";
import type { Category, Product } from "@/lib/types";
import { formatZar, slugify } from "@/lib/format";
import { JewelryImage } from "./JewelryImage";

export function AdminCatalogManager({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [finish, setFinish] = useState("18k Gold Vermeil");
  const [description, setDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  const [variantProductId, setVariantProductId] = useState(products[0]?.id ?? "");
  const [sku, setSku] = useState("");
  const [label, setLabel] = useState("");
  const [priceZar, setPriceZar] = useState("1850");
  const [stockQty, setStockQty] = useState("5");
  const [imageUrl, setImageUrl] = useState("/images/placeholder-jewelry.svg");

  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Upload failed.");
        return;
      }
      setImageUrl(data.url);
      setMessage("Image uploaded to jewelry-media bucket.");
    } catch {
      setError("Network error during upload.");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) await uploadFile(file);
  };

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product: {
          title,
          slug: slug || slugify(title),
          category_id: categoryId,
          finish,
          description,
          is_active: true,
          is_featured: isFeatured,
        },
      }),
    });
    const data = (await res.json()) as { error?: string; product?: { id: string } };
    if (!res.ok) {
      setError(data.error ?? "Failed to save product.");
      return;
    }
    setMessage(`Saved product "${title}".`);
    if (data.product?.id) setVariantProductId(data.product.id);
    setTitle("");
    setSlug("");
    setDescription("");
    router.refresh();
  };

  const handleCreateVariant = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const cents = Math.round(Number(priceZar) * 100);
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variant: {
          product_id: variantProductId,
          sku: sku.toUpperCase(),
          label,
          price_cents_zar: cents,
          stock_qty: Number(stockQty),
          image_urls: [imageUrl],
        },
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Failed to save variant.");
      return;
    }
    setMessage(`Saved SKU ${sku.toUpperCase()}.`);
    setSku("");
    setLabel("");
    router.refresh();
  };

  const handleDeleteVariant = async (variantId: string, variantSku: string) => {
    if (!window.confirm(`Delete variant ${variantSku}?`)) return;
    const res = await fetch(
      `/api/admin/products?variantId=${encodeURIComponent(variantId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setMessage(`Deleted ${variantSku}.`);
      router.refresh();
    } else {
      setError("Could not delete variant.");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#D4AF37]">
          Catalog Engine
        </p>
        <h1 className="mt-1 font-display text-4xl text-[#E5E7EB]">
          Products & Variants
        </h1>
      </div>

      {message ? (
        <div className="border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3 text-xs text-[#E5E7EB]">
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Product form */}
        <form
          onSubmit={handleCreateProduct}
          className="space-y-4 border hairline bg-[#13161D] p-6"
        >
          <h2 className="flex items-center gap-2 font-display text-2xl text-[#E5E7EB]">
            <Plus className="h-4 w-4 text-[#D4AF37]" />
            Add / Update Product
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Product title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slug) setSlug(slugify(e.target.value));
              }}
              className="border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              required
              placeholder="slug-name"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              className="border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Finish (e.g. 18k Gold Vermeil)"
              value={finish}
              onChange={(e) => setFinish(e.target.value)}
              className="border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Editorial description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
          />
          <label className="flex items-center gap-2 text-xs text-[#9CA3AF]">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="accent-[#D4AF37]"
            />
            Feature on homepage
          </label>
          <button
            type="submit"
            className="btn-gold px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em]"
          >
            Save Product
          </button>
        </form>

        {/* Variant + Drag-and-drop upload form */}
        <form
          onSubmit={handleCreateVariant}
          className="space-y-4 border hairline bg-[#13161D] p-6"
        >
          <h2 className="flex items-center gap-2 font-display text-2xl text-[#E5E7EB]">
            <Plus className="h-4 w-4 text-[#D4AF37]" />
            Add / Update Variant (SKU)
          </h2>
          <select
            value={variantProductId}
            onChange={(e) => setVariantProductId(e.target.value)}
            className="w-full border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="SKU (e.g. MJ-BR-009-16)"
              value={sku}
              onChange={(e) => setSku(e.target.value.toUpperCase())}
              className="border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              required
              placeholder="Label (e.g. 16 cm — Small)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              type="number"
              min="1"
              step="0.01"
              placeholder="Price (ZAR)"
              value={priceZar}
              onChange={(e) => setPriceZar(e.target.value)}
              className="border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            />
            <input
              required
              type="number"
              min="0"
              step="1"
              placeholder="Stock Qty"
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              className="border hairline bg-[#0B0C10] px-3 py-2 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-white/20 bg-[#0B0C10] p-4 text-center text-xs text-[#9CA3AF] hover:border-[#D4AF37]"
          >
            <UploadCloud className="h-5 w-5 text-[#D4AF37]" />
            <p className="mt-1">
              {uploading
                ? "Uploading..."
                : "Drag & drop JPEG/PNG/WebP (max 5 MB) or choose file"}
            </p>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadFile(file);
              }}
              className="mt-2 text-[11px]"
            />
          </div>

          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Image URL"
            className="w-full border hairline bg-[#0B0C10] px-3 py-2 text-xs text-[#9CA3AF] focus:border-[#D4AF37] focus:outline-none"
          />

          <button
            type="submit"
            disabled={uploading}
            className="btn-gold px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em]"
          >
            Save Variant
          </button>
        </form>
      </div>

      {/* Existing catalog table */}
      <div className="overflow-x-auto border hairline bg-[#13161D]">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="border-b hairline bg-[#0B0C10]/60 text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]">
            <tr>
              <th className="px-4 py-3">Piece</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Option</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {products.flatMap((product) =>
              product.variants.map((variant) => (
                <tr key={variant.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 shrink-0">
                        <JewelryImage
                          src={variant.image_urls[0]}
                          alt={product.title}
                          aspect="square"
                          sizes="40px"
                        />
                      </div>
                      <div>
                        <p className="font-medium text-[#E5E7EB]">{product.title}</p>
                        <p className="text-[11px] text-[#9CA3AF]">
                          {product.category?.name} · {product.finish}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[#D4AF37]">{variant.sku}</td>
                  <td className="px-4 py-3 text-[#E5E7EB]">{variant.label}</td>
                  <td className="px-4 py-3 tabular-nums text-[#E5E7EB]">
                    {formatZar(variant.price_cents_zar)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${
                        variant.stock_qty <= 3
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {variant.stock_qty} in stock
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void handleDeleteVariant(variant.id, variant.sku)}
                      aria-label={`Delete ${variant.sku}`}
                      className="text-[#9CA3AF] hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
