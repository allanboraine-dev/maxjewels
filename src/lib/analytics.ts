import type { ConsentChoice } from "./types";

const CONSENT_STORAGE_KEY = "mj_popia_consent_v1";

export function readConsent(): ConsentChoice {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === "accepted" || val === "rejected") return val;
    return null;
  } catch {
    return null;
  }
}

export function writeConsent(choice: "accepted" | "rejected"): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    window.dispatchEvent(new CustomEvent("mj:consent-changed", { detail: choice }));
  } catch {
    // Ignore storage quota errors
  }
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    ttq?: {
      track?: (event: string, data?: Record<string, unknown>) => void;
    };
  }
}

interface AnalyticsItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity: number;
}

function hasConsent(): boolean {
  return readConsent() === "accepted";
}

export function trackViewItem(item: AnalyticsItem): void {
  if (!hasConsent() || typeof window === "undefined") return;
  window.gtag?.("event", "view_item", {
    currency: "ZAR",
    value: item.price,
    items: [item],
  });
  window.fbq?.("track", "ViewContent", {
    currency: "ZAR",
    value: item.price,
    content_ids: [item.item_id],
    content_type: "product",
  });
  window.ttq?.track?.("ViewContent", {
    currency: "ZAR",
    value: item.price,
    content_id: item.item_id,
  });
}

export function trackAddToCart(item: AnalyticsItem): void {
  if (!hasConsent() || typeof window === "undefined") return;
  window.gtag?.("event", "add_to_cart", {
    currency: "ZAR",
    value: item.price * item.quantity,
    items: [item],
  });
  window.fbq?.("track", "AddToCart", {
    currency: "ZAR",
    value: item.price * item.quantity,
    content_ids: [item.item_id],
    content_type: "product",
  });
  window.ttq?.track?.("AddToCart", {
    currency: "ZAR",
    value: item.price * item.quantity,
    content_id: item.item_id,
  });
}

export function trackBeginCheckout(items: AnalyticsItem[], totalZar: number): void {
  if (!hasConsent() || typeof window === "undefined") return;
  window.gtag?.("event", "begin_checkout", {
    currency: "ZAR",
    value: totalZar,
    items,
  });
  window.fbq?.("track", "InitiateCheckout", {
    currency: "ZAR",
    value: totalZar,
    content_ids: items.map((i) => i.item_id),
  });
  window.ttq?.track?.("InitiateCheckout", {
    currency: "ZAR",
    value: totalZar,
  });
}

export function trackPurchase(params: {
  transactionId: string;
  totalZar: number;
  items: AnalyticsItem[];
}): void {
  if (!hasConsent() || typeof window === "undefined") return;
  window.gtag?.("event", "purchase", {
    transaction_id: params.transactionId,
    currency: "ZAR",
    value: params.totalZar,
    items: params.items,
  });
  window.fbq?.("track", "Purchase", {
    currency: "ZAR",
    value: params.totalZar,
    content_ids: params.items.map((i) => i.item_id),
  });
  window.ttq?.track?.("CompletePayment", {
    currency: "ZAR",
    value: params.totalZar,
  });
}
