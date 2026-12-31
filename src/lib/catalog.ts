import type { Category, Product, ProductVariant } from "./types";
import { SEED_CATEGORIES, SEED_PRODUCTS } from "./seed-catalog";
import { isSupabaseConfigured } from "./supabase/config";
import { createServerSupabaseClient } from "./supabase/server";

interface DbProductRow {
  id: string;
  slug: string;
  title: string;
  category_id: string;
  description: string;
  finish: string;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  categories?: Category | Category[] | null;
  product_variants?: ProductVariant[] | null;
}

function normalizeProduct(row: DbProductRow): Product {
  const category = Array.isArray(row.categories)
    ? row.categories[0] ?? null
    : row.categories ?? null;
  const variants = [...(row.product_variants ?? [])].sort(
    (a, b) => a.price_cents_zar - b.price_cents_zar
  );
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category_id: row.category_id,
    category,
    description: row.description,
    finish: row.finish,
    is_active: row.is_active,
    is_featured: row.is_featured,
    created_at: row.created_at,
    variants,
  };
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) {
    return SEED_CATEGORIES;
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return SEED_CATEGORIES;
    const { data, error } = await supabase
      .from("categories")
      .select("id, slug, name, sort_order")
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) return SEED_CATEGORIES;
    return data as Category[];
  } catch {
    return SEED_CATEGORIES;
  }
}

export async function getActiveProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return SEED_PRODUCTS;
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return SEED_PRODUCTS;
    const { data, error } = await supabase
      .from("products")
      .select(
        `
        id, slug, title, category_id, description, finish, is_active, is_featured, created_at,
        categories ( id, slug, name, sort_order ),
        product_variants ( id, product_id, sku, label, price_cents_zar, stock_qty, image_urls )
      `
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) return SEED_PRODUCTS;
    return (data as DbProductRow[]).map(normalizeProduct);
  } catch {
    return SEED_PRODUCTS;
  }
}

export async function getFeaturedProducts(): Promise<Product[]> {
  const all = await getActiveProducts();
  return all.filter((p) => p.is_featured).slice(0, 6);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) {
    return SEED_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return SEED_PRODUCTS.find((p) => p.slug === slug) ?? null;
    const { data, error } = await supabase
      .from("products")
      .select(
        `
        id, slug, title, category_id, description, finish, is_active, is_featured, created_at,
        categories ( id, slug, name, sort_order ),
        product_variants ( id, product_id, sku, label, price_cents_zar, stock_qty, image_urls )
      `
      )
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) {
      return SEED_PRODUCTS.find((p) => p.slug === slug) ?? null;
    }
    return normalizeProduct(data as DbProductRow);
  } catch {
    return SEED_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
}
