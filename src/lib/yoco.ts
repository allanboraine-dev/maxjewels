import crypto from "crypto";

export interface CreateYocoCheckoutInput {
  amountCentsZar: number;
  orderRef: string;
  customerEmail: string;
  successUrl: string;
  cancelUrl: string;
  failureUrl: string;
}

export interface YocoCheckoutResponse {
  id: string;
  redirectUrl: string;
}

export async function createYocoCheckout(
  input: CreateYocoCheckoutInput
): Promise<YocoCheckoutResponse> {
  const secretKey = process.env.YOCO_SECRET_KEY;
  if (!secretKey || secretKey.includes("replace_me")) {
    throw new Error("YOCO_SECRET_KEY is not configured.");
  }

  const response = await fetch("https://payments.yoco.com/api/checkouts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: input.amountCentsZar,
      currency: "ZAR",
      cancelUrl: input.cancelUrl,
      successUrl: input.successUrl,
      failureUrl: input.failureUrl,
      metadata: {
        orderRef: input.orderRef,
        customerEmail: input.customerEmail,
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Yoco checkout creation failed (${response.status}): ${body.slice(0, 240)}`);
  }

  const data = (await response.json()) as { id?: string; redirectUrl?: string };
  if (!data.id || !data.redirectUrl) {
    throw new Error("Yoco API returned an unexpected checkout payload.");
  }

  return {
    id: data.id,
    redirectUrl: data.redirectUrl,
  };
}

/**
 * Verifies Yoco Standard Webhooks signature (HMAC-SHA256).
 * Format: `webhook-signature: v1,<base64sig>` (may contain space-delimited multiple signatures).
 * Signed content: `${webhook-id}.${webhook-timestamp}.${rawBody}`
 */
export function verifyYocoWebhookSignature(params: {
  rawBody: string;
  webhookId: string | null;
  webhookTimestamp: string | null;
  webhookSignature: string | null;
  secret?: string;
  toleranceSeconds?: number;
}): boolean {
  const secret = params.secret ?? process.env.YOCO_WEBHOOK_SECRET;
  if (!secret || secret.includes("replace_me")) return false;
  if (!params.webhookId || !params.webhookTimestamp || !params.webhookSignature) {
    return false;
  }

  const ts = Number(params.webhookTimestamp);
  if (!Number.isFinite(ts)) return false;

  const tolerance = params.toleranceSeconds ?? 300;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > tolerance) {
    return false;
  }

  const keyBase64 = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const keyBytes = Buffer.from(keyBase64, "base64");
  const signedPayload = `${params.webhookId}.${params.webhookTimestamp}.${params.rawBody}`;
  const expected = crypto
    .createHmac("sha256", keyBytes)
    .update(signedPayload, "utf8")
    .digest("base64");
  const expectedBuf = Buffer.from(expected, "utf8");

  const candidates = params.webhookSignature.split(" ");
  for (const part of candidates) {
    const [version, sig] = part.split(",");
    if (version !== "v1" || !sig) continue;
    const sigBuf = Buffer.from(sig, "utf8");
    if (sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return true;
    }
  }

  return false;
}
