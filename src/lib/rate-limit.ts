/**
 * Lightweight fixed-window limiter for single-instance deployments.
 * This is a defense-in-depth control, not a substitute for an edge/shared limiter
 * when the application runs on multiple instances.
 */
type Bucket = { count: number; resetAt: number };

const store = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;
let operations = 0;

function prune(now: number) {
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) store.delete(key);
  }
  // Bound memory even when a caller can generate many distinct keys.
  while (store.size >= MAX_BUCKETS) {
    const oldest = store.keys().next().value as string | undefined;
    if (oldest === undefined) break;
    store.delete(oldest);
  }
}

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; remaining: number } {
  const now = Date.now();
  if (++operations % 128 === 0 || store.size >= MAX_BUCKETS) prune(now);
  const bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: Math.max(0, limit - 1) };
  }
  bucket.count += 1;
  if (bucket.count > limit) return { ok: false, remaining: 0 };
  return { ok: true, remaining: Math.max(0, limit - bucket.count) };
}

export function resetRateLimits() {
  store.clear();
  operations = 0;
}
