/**
 * SHRIVI Production Security - Memory/IP Rate Limiter
 * Protects authentication endpoints from credential-stuffing and brute-force attacks.
 */

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

class RateLimiter {
  private attempts: Map<string, RateLimitRecord> = new Map();

  /**
   * Check whether an identifier (e.g. IP + endpoint or email) has exceeded limits.
   * @param key Unique identifier for the rate limit subject
   * @param maxAttempts Max allowed attempts within the window
   * @param windowMs Time window in milliseconds
   */
  public check(
    key: string,
    maxAttempts = 5,
    windowMs = 15 * 60 * 1000 // 15 minutes default
  ): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const now = Date.now();
    const record = this.attempts.get(key);

    if (!record || record.resetAt < now) {
      this.attempts.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: maxAttempts - 1, retryAfterSeconds: 0 };
    }

    if (record.count >= maxAttempts) {
      const retryAfterSeconds = Math.ceil((record.resetAt - now) / 1000);
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    record.count += 1;
    this.attempts.set(key, record);
    return {
      allowed: true,
      remaining: maxAttempts - record.count,
      retryAfterSeconds: 0,
    };
  }

  public reset(key: string): void {
    this.attempts.delete(key);
  }
}

export const authRateLimiter = new RateLimiter();
