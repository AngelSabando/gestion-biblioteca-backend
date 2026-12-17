const DEFAULT_WINDOW_MS = 5 * 60 * 1000;
const DEFAULT_MAX_ATTEMPTS = 5;
const MAX_TRACKED_KEYS = 5000;

export class LoginRateLimiter {
  constructor({ windowMs = DEFAULT_WINDOW_MS, maxAttempts = DEFAULT_MAX_ATTEMPTS } = {}) {
    this.windowMs = windowMs;
    this.maxAttempts = maxAttempts;
    this.attempts = new Map();
  }

  prune(now = Date.now()) {
    for (const [key, entry] of this.attempts.entries()) {
      if (entry.resetAt <= now) {
        this.attempts.delete(key);
      }
    }
    if (this.attempts.size > MAX_TRACKED_KEYS) {
      const overflow = this.attempts.size - MAX_TRACKED_KEYS;
      const keys = this.attempts.keys();
      for (let i = 0; i < overflow; i += 1) {
        const nextKey = keys.next().value;
        if (nextKey !== undefined) {
          this.attempts.delete(nextKey);
        }
      }
    }
  }

  buildKey(ip, email) {
    const safeIp = String(ip || 'unknown');
    const safeEmail = String(email || '').trim().toLowerCase();
    return `${safeIp}::${safeEmail}`;
  }

  check(ip, email, now = Date.now()) {
    const key = this.buildKey(ip, email);
    const entry = this.attempts.get(key);
    if (!entry) {
      return { blocked: false, retryAfterSeconds: 0 };
    }
    if (entry.resetAt <= now) {
      this.attempts.delete(key);
      return { blocked: false, retryAfterSeconds: 0 };
    }
    if (entry.count >= this.maxAttempts) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      return { blocked: true, retryAfterSeconds };
    }
    return { blocked: false, retryAfterSeconds: 0 };
  }

  recordFailure(ip, email, now = Date.now()) {
    this.prune(now);
    const key = this.buildKey(ip, email);
    const existing = this.attempts.get(key);
    if (!existing || existing.resetAt <= now) {
      this.attempts.set(key, { count: 1, resetAt: now + this.windowMs });
      return 1;
    }
    existing.count += 1;
    return existing.count;
  }

  clear(ip, email) {
    this.attempts.delete(this.buildKey(ip, email));
  }

  resetAll() {
    this.attempts.clear();
  }
}

export const loginRateLimiter = new LoginRateLimiter();
