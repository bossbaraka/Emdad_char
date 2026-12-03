/**
 * End-to-end check of the payment verification path:
 *  1. create a donation through the public API
 *  2. deliver a correctly signed webhook twice
 *  3. assert the donation succeeds once and the project total only moves once
 *  4. assert an unsigned/invalid payload is rejected
 */
import crypto from "node:crypto";
import Database from "better-sqlite3";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? "whsec_dev_test_secret";
const db = new Database("./data/emdad.db", { readonly: true });

const project = db.prepare("SELECT id, raised FROM projects WHERE slug = 'learning-kits'").get();
const before = { raised: project.raised };

const res = await fetch(`${BASE}/api/donations`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    amount: 25000,
    currency: "USD",
    type: "PROJECT",
    projectId: project.id,
    donorName: "Webhook Test",
    donorEmail: `test-${Date.now()}@example.org`,
    consent: true,
  }),
});
const created = await res.json();
console.log("1. donation created:", res.status, created.reference, created.mode);

const intentId = `pi_test_${Date.now()}`;
const event = {
  id: `evt_test_${Date.now()}`,
  object: "event",
  type: "payment_intent.succeeded",
  data: {
    object: {
      id: intentId,
      object: "payment_intent",
      amount: 25000,
      amount_received: 25000,
      currency: "usd",
      metadata: { donationId: created.donationId },
    },
  },
};
const payload = JSON.stringify(event);
const ts = Math.floor(Date.now() / 1000);
const sig = crypto.createHmac("sha256", SECRET).update(`${ts}.${payload}`).digest("hex");
const header = `t=${ts},v1=${sig}`;

const send = (body, signature) =>
  fetch(`${BASE}/api/webhooks/stripe`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "stripe-signature": signature },
    body,
  });

const first = await send(payload, header);
const second = await send(payload, header);
console.log("2. webhook first:", first.status, await first.json());
console.log("3. webhook duplicate:", second.status, await second.json());

const bad = await send(payload, "t=1,v1=deadbeef");
console.log("4. bad signature:", bad.status, await bad.json());

const check = await fetch(`${BASE}/api/donations/${created.donationId}`).then((r) => r.json());
console.log("5. donation status:", check.status);

const after = new Database("./data/emdad.db", { readonly: true })
  .prepare("SELECT raised FROM projects WHERE slug = 'learning-kits'")
  .get();
console.log("6. project raised:", before.raised, "->", after.raised, after.raised - before.raised === 25000 ? "✓ counted once" : "✗ WRONG");

const ok =
  first.status === 200 &&
  second.status === 200 &&
  bad.status === 400 &&
  check.status === "SUCCEEDED" &&
  after.raised - before.raised === 25000;
console.log(ok ? "\nALL CHECKS PASSED" : "\nCHECKS FAILED");
process.exit(ok ? 0 : 1);
