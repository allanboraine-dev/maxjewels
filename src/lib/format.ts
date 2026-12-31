export function formatZar(cents: number): string {
  const rands = cents / 100;
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rands);
}

export function formatZarCompact(cents: number): string {
  const rands = cents / 100;
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: rands % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rands);
}

export function sanitizeWhatsappPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `27${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsappInquiryUrl(params: {
  title: string;
  sku: string;
  variantLabel: string;
  url: string;
  priceCentsZar?: number;
}): string {
  const number = sanitizeWhatsappPhone(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "27820000000"
  );
  const priceText = params.priceCentsZar ? ` (${formatZarCompact(params.priceCentsZar)})` : "";
  const message = [
    `Hello Max Jewels Concierge,`,
    `I would like to inquire about:`,
    `• Piece: ${params.title}`,
    `• Variant: ${params.variantLabel}${priceText}`,
    `• SKU: ${params.sku}`,
    `• Link: ${params.url}`,
  ].join("\n");

  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsappOrderUrl(params: {
  customerPhone: string;
  customerName: string;
  orderRef: string;
  status: string;
}): string {
  const number = sanitizeWhatsappPhone(params.customerPhone);
  const message = `Hi ${params.customerName}, thank you for shopping with Max Jewels. Your order ${params.orderRef} is currently marked as ${params.status}. Please reply here if you need any assistance.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "https://maxjewels.co.za";
  return raw.replace(/\/+$/, "");
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? "");
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}
