import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyWebhookSignature } from "@/modules/payments/signature";

const SECRET = "whsec_unit_test_secret";

function sign(body: string, secret = SECRET, timestamp = Math.floor(Date.now() / 1000)) {
  const signature = crypto.createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return `t=${timestamp},v1=${signature}`;
}

describe("Stripe webhook signature verification", () => {
  const body = JSON.stringify({ id: "evt_1", type: "payment_intent.succeeded" });

  it("accepts a correctly signed payload", () => {
    expect(verifyWebhookSignature(body, sign(body), SECRET).valid).toBe(true);
  });

  it("rejects a payload signed with a different secret", () => {
    const result = verifyWebhookSignature(body, sign(body, "whsec_wrong"), SECRET);
    expect(result.valid).toBe(false);
    expect(result.reason).toBe("signature-mismatch");
  });

  it("rejects a tampered body", () => {
    const header = sign(body);
    const tampered = body.replace("evt_1", "evt_2");
    expect(verifyWebhookSignature(tampered, header, SECRET).valid).toBe(false);
  });

  it("rejects a missing signature header", () => {
    expect(verifyWebhookSignature(body, null, SECRET)).toMatchObject({ valid: false, reason: "missing-signature-header" });
  });

  it("rejects a malformed header", () => {
    expect(verifyWebhookSignature(body, "garbage", SECRET)).toMatchObject({ valid: false, reason: "malformed-header" });
  });

  it("rejects replayed requests older than the tolerance window", () => {
    const old = Math.floor(Date.now() / 1000) - 3600;
    expect(verifyWebhookSignature(body, sign(body, SECRET, old), SECRET)).toMatchObject({
      valid: false,
      reason: "timestamp-outside-tolerance",
    });
  });

  it("accepts multiple v1 signatures when one matches", () => {
    const valid = sign(body);
    const value = valid.split("v1=")[1];
    const header = `t=${valid.split("t=")[1].split(",")[0]},v1=deadbeef,v1=${value}`;
    expect(verifyWebhookSignature(body, header, SECRET).valid).toBe(true);
  });
});
