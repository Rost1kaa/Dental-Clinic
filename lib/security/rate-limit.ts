type RateLimitEntry = {
  count: number;
  resetAt: number;
};

type RateLimitConfig = {
  key: string;
  limit: number;
  windowMs: number;
};

type RateLimitResult = {
  allowed: boolean;
  retryAfterMs: number;
};

declare global {
  var __cyanSmileRateLimitStore: Map<string, RateLimitEntry> | undefined;
}

const store = globalThis.__cyanSmileRateLimitStore ?? new Map<string, RateLimitEntry>();
globalThis.__cyanSmileRateLimitStore = store;

function cleanupExpiredEntries(now: number): void {
  for (const [key, value] of store.entries()) {
    if (value.resetAt <= now) {
      store.delete(key);
    }
  }
}

export function applyRateLimit({key, limit, windowMs}: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  cleanupExpiredEntries(now);

  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    store.set(key, {count: 1, resetAt: now + windowMs});
    return {allowed: true, retryAfterMs: 0};
  }

  if (existing.count >= limit) {
    return {allowed: false, retryAfterMs: Math.max(existing.resetAt - now, 0)};
  }

  existing.count += 1;
  store.set(key, existing);

  return {allowed: true, retryAfterMs: 0};
}
