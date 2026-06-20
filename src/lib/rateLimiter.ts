/**
 * In-memory rate limiter by IP address
 * Useful for abuse prevention, API quotas, brute-force protection
 */

interface RateLimitBucket {
  count: number;
  resetTime: number;
}

class RateLimiter {
  private buckets: Map<string, RateLimitBucket> = new Map();
  private windowSizeMs: number;
  private maxRequests: number;

  constructor(
    maxRequests: number = 30, // requests per window
    windowSizeMs: number = 60000 // 1 minute
  ) {
    this.maxRequests = maxRequests;
    this.windowSizeMs = windowSizeMs;

    // Cleanup expired buckets every 5 minutes
    setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  /**
   * Check if request is allowed
   * @returns { allowed: boolean, remaining: number, resetAt: number }
   */
  check(identifier: string): { allowed: boolean; remaining: number; resetAt: number } {
    const now = Date.now();
    const bucket = this.buckets.get(identifier);

    // No bucket or expired — create new
    if (!bucket || now >= bucket.resetTime) {
      const newBucket: RateLimitBucket = {
        count: 1,
        resetTime: now + this.windowSizeMs,
      };
      this.buckets.set(identifier, newBucket);
      return {
        allowed: true,
        remaining: this.maxRequests - 1,
        resetAt: newBucket.resetTime,
      };
    }

    // Bucket exists — increment and check limit
    bucket.count += 1;
    const allowed = bucket.count <= this.maxRequests;
    const remaining = Math.max(0, this.maxRequests - bucket.count);

    return {
      allowed,
      remaining,
      resetAt: bucket.resetTime,
    };
  }

  /**
   * Get remaining requests for identifier
   */
  getRemaining(identifier: string): number {
    const bucket = this.buckets.get(identifier);
    if (!bucket || Date.now() >= bucket.resetTime) {
      return this.maxRequests;
    }
    return Math.max(0, this.maxRequests - bucket.count);
  }

  /**
   * Get reset time for identifier
   */
  getResetAt(identifier: string): number {
    const bucket = this.buckets.get(identifier);
    if (!bucket) {
      return Date.now() + this.windowSizeMs;
    }
    return bucket.resetTime;
  }

  /**
   * Reset specific identifier
   */
  reset(identifier: string): void {
    this.buckets.delete(identifier);
  }

  /**
   * Clear all buckets
   */
  clear(): void {
    this.buckets.clear();
  }

  /**
   * Cleanup expired buckets
   */
  private cleanup(): void {
    const now = Date.now();
    const expired: string[] = [];

    for (const [id, bucket] of this.buckets) {
      if (now >= bucket.resetTime) {
        expired.push(id);
      }
    }

    expired.forEach((id) => this.buckets.delete(id));
  }
}

// Global singleton for API rate limiting
export const apiLimiter = new RateLimiter(
  parseInt(process.env.RATE_LIMIT_REQUESTS || '30', 10),
  parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10)
);

// Export for testing
export { RateLimiter };
