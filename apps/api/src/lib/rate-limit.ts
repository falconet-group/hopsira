// Sliding-window rate limiter kept in memory (phase 1 moves it to Redis, spec 12 §5).
// Keys may contain an IP address; they live only in memory and are never logged or stored.

export interface LimitResult {
  ok: boolean;
  retryAfterSeconds: number;
}

export class RateLimiter {
  private hits = new Map<string, number[]>();
  private sweep: NodeJS.Timeout;

  constructor(private now: () => number = () => Date.now()) {
    this.sweep = setInterval(() => this.prune(), 60_000);
    this.sweep.unref();
  }

  hit(key: string, limit: number, windowMs: number): LimitResult {
    const t = this.now();
    const list = (this.hits.get(key) ?? []).filter((x) => x > t - windowMs);
    if (list.length >= limit) {
      this.hits.set(key, list);
      const oldest = list[0] ?? t;
      return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - t) / 1000)) };
    }
    list.push(t);
    this.hits.set(key, list);
    return { ok: true, retryAfterSeconds: 0 };
  }

  /** Would the next hit pass? Counts nothing: used to count only failed tries. */
  peek(key: string, limit: number, windowMs: number): LimitResult {
    const t = this.now();
    const list = (this.hits.get(key) ?? []).filter((x) => x > t - windowMs);
    if (list.length < limit) return { ok: true, retryAfterSeconds: 0 };
    const oldest = list[0] ?? t;
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - t) / 1000)) };
  }

  private prune() {
    const cutoff = this.now() - 3_600_000;
    for (const [k, list] of this.hits) {
      if ((list.at(-1) ?? 0) < cutoff) this.hits.delete(k);
    }
  }

  close() {
    clearInterval(this.sweep);
  }
}
