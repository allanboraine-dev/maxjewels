export type OrderStatus =
  | "pending"
  | "paid"
  | "packed"
  | "shipped"
  | "delivered"
  | "failed"
  | "refunded"
  | "cancelled";

export interface Category {
  id: string;
  slug: string;
  name: string;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  label: string;
  price_cents_zar: number;
  stock_qty: number;
  image_urls: string[];
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  category_id: string;
  category?: Category | null;
  description: string;
  finish: string;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  variants: ProductVariant[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  variant_id: string;
  sku: string;
  product_title: string;
  variant_label: string;
  unit_price_cents_zar: number;
  qty: number;
  line_total_cents_zar: number;
}

export interface Order {
  id: string;
  order_ref: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  subtotal_cents_zar: number;
  shipping_cents_zar?: number;
  total_cents_zar?: number;
  status: OrderStatus;
  yoco_checkout_id?: string | null;
  yoco_payment_id: string | null;
  paid_at?: string | null;
  notes?: string | null;
  order_notes?: string | null;
  created_at: string;
  items?: OrderItem[];
}

export interface CartItem {
  variantId: string;
  productId: string;
  productSlug: string;
  productTitle: string;
  variantLabel: string;
  sku: string;
  priceCentsZar: number;
  imageUrl: string;
  qty: number;
  maxStock: number;
  finish: string;
  categorySlug: string;
}

export interface CsvCatalogRow {
  rowNumber: number;
  sku: string;
  productSlug: string;
  title: string;
  categorySlug: string;
  finish: string;
  label: string;
  priceCentsZar: number;
  stockQty: number;
  description: string;
  imageUrls: string[];
  isActive: boolean;
  isFeatured: boolean;
  action: "insert" | "update";
  diffSummary: string[];
}

export interface CsvRowError {
  rowNumber: number;
  sku: string;
  message: string;
}

export interface CsvDryRunResult {
  totalRows: number;
  validRows: CsvCatalogRow[];
  errorRows: CsvRowError[];
  inserts: number;
  updates: number;
}

export type ConsentChoice = "accepted" | "rejected" | null;
