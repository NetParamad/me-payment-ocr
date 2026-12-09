export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export type RateLimiter = {
  check(key: string, now?: number): RateLimitResult;
  reset(): void;
};

type Options = {
  limit: number;
  windowMs: number;
  maxKeys?: number;
};

/**
 * Sliding-window limiter held in memory. One window per process:
 * on multi-instance hosting each instance budgets separately.
 */
export function createRateLimiter({
  limit,
  windowMs,
  maxKeys = 5_000,
}: Options): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    check(key, now = Date.now()): RateLimitResult {
      const cutoff = now - windowMs;
      const recent = (hits.get(key) ?? []).filter((at) => at > cutoff);

      if (recent.length >= limit) {
        const retryAfterMs = recent[0] + windowMs - now;
        hits.set(key, recent);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
        };
      }

      recent.push(now);
      hits.set(key, recent);

      if (hits.size > maxKeys) {
        const oldest = hits.keys().next().value;
        if (oldest !== undefined) hits.delete(oldest);
      }

      return {
        allowed: true,
        remaining: limit - recent.length,
        retryAfterSeconds: 0,
      };
    },

    reset() {
      hits.clear();
    },
  };
}

function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

let limiter: RateLimiter | null = null;

export function getRateLimiter(env: NodeJS.ProcessEnv = process.env): RateLimiter {
  if (!limiter) {
    limiter = createRateLimiter({
      limit: positiveInt(env.OCR_RATE_LIMIT_MAX, 10),
      windowMs: positiveInt(env.OCR_RATE_LIMIT_WINDOW_MS, 60_000),
    });
  }
  return limiter;
}

export function resetRateLimiter(): void {
  limiter = null;
}

export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}
