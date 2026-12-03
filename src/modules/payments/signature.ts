import crypto from "node:crypto";

/**
 * Stripe webhook signature verification (v1 scheme).
 *
 * Implemented explicitly rather than via the SDK so that verification depends
 * only on the webhook signing secret — the API key is irrelevant to trusting an
 * inbound event, and should never be a precondition for checking a signature.
 *
 * Scheme: header "t=<unix>,v1=<hex hmac_sha256(secret, "<t>.<raw body>")>"
 * A tolerance window rejects replayed captures of old requests.
 */
export interface VerifyResult {
  valid: boolean;
  reason?: string;
}

export function verifyWebhookSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  toleranceSeconds = 300,
): VerifyResult {
  if (!header) return { valid: false, reason: "missing-signature-header" };
  if (!secret) return { valid: false, reason: "missing-secret" };

  const parts = header.split(",").reduce<Record<string, string[]>>((acc, segment) => {
    const [key, value] = segment.split("=");
    if (!key || !value) return acc;
    (acc[key.trim()] ??= []).push(value.trim());
    return acc;
  }, {});

  const timestamp = parts.t?.[0];
  const signatures = parts.v1 ?? [];
  if (!timestamp || signatures.length === 0) return { valid: false, reason: "malformed-header" };

  const timestampSeconds = Number.parseInt(timestamp, 10);
  if (!Number.isFinite(timestampSeconds)) return { valid: false, reason: "invalid-timestamp" };

  const age = Math.abs(Math.floor(Date.now() / 1000) - timestampSeconds);
  if (age > toleranceSeconds) return { valid: false, reason: "timestamp-outside-tolerance" };

  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const expectedBuffer = Buffer.from(expected, "utf8");

  const matched = signatures.some((candidate) => {
    const candidateBuffer = Buffer.from(candidate, "utf8");
    if (candidateBuffer.length !== expectedBuffer.length) return false;
    return crypto.timingSafeEqual(candidateBuffer, expectedBuffer);
  });

  return matched ? { valid: true } : { valid: false, reason: "signature-mismatch" };
}
