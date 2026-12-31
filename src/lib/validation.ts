import { z } from "zod";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const orderStatusSchema = z.enum([
  "pending",
  "paid",
  "packed",
  "shipped",
  "delivered",
  "failed",
  "refunded",
  "cancelled",
]);

export const checkoutIntentSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required").max(120),
  customerEmail: z.string().trim().email("Enter a valid email address").max(160),
  customerPhone: z
    .string()
    .trim()
    .min(9, "Enter a valid South African phone number")
    .max(24),
  items: z
    .array(
      z.object({
        sku: z.string().trim().min(2).max(64),
        qty: z.number().int().min(1).max(20),
      })
    )
    .min(1, "Your bag is empty"),
});

export const productUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  title: z.string().trim().min(2).max(160),
  category_id: z.string().uuid(),
  description: z.string().trim().max(2000).default(""),
  finish: z.string().trim().min(2).max(80),
  is_active: z.boolean().default(true),
  is_featured: z.boolean().default(false),
});

export const variantUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  product_id: z.string().uuid(),
  sku: z.string().trim().min(2).max(64),
  label: z.string().trim().min(1).max(120),
  price_cents_zar: z.number().int().positive("Price must be greater than R0"),
  stock_qty: z.number().int().min(0, "Stock cannot be negative"),
  image_urls: z.array(z.string().trim().min(1)).default([]),
});

export const csvCommitRowSchema = z.object({
  sku: z.string().trim().min(2).max(64),
  productSlug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(160),
  categorySlug: z.enum(["bracelets", "earrings", "necklaces"]),
  finish: z.string().trim().min(2).max(80),
  label: z.string().trim().min(1).max(120),
  priceCentsZar: z.number().int().positive(),
  stockQty: z.number().int().min(0),
  description: z.string().trim().max(2000).default(""),
  imageUrls: z.array(z.string().trim().min(1)).default([]),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export function validateImageMagicBytes(buffer: Uint8Array, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    );
  }
  return false;
}

export const ORDER_TRANSITIONS: Record<string, readonly string[]> = {
  pending: ["paid", "failed", "cancelled", "refunded"],
  paid: ["packed", "refunded", "cancelled"],
  packed: ["shipped", "refunded"],
  shipped: ["delivered", "refunded"],
  delivered: ["refunded"],
  failed: ["pending", "cancelled"],
  refunded: [],
  cancelled: [],
};

export function getAllowedOrderTransitions(currentStatus: string): readonly string[] {
  return [currentStatus, ...(ORDER_TRANSITIONS[currentStatus] ?? [])];
}

export function canTransitionOrderStatus(from: string, to: string): boolean {
  if (from === to) return true;
  return ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}
