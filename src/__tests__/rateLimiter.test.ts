import { describe, it, expect, beforeEach } from 'vitest';
import { RateLimiter } from '../lib/rateLimiter';

describe('RateLimiter', () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter(5, 1000); // 5 requests per 1 second
  });

  it('should allow requests within limit', () => {
    for (let i = 0; i < 5; i++) {
      const result = limiter.check('test-ip');
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(5 - i - 1);
    }
  });

  it('should block requests exceeding limit', () => {
    for (let i = 0; i < 5; i++) {
      limiter.check('test-ip');
    }

    const result = limiter.check('test-ip');
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it('should track different IPs separately', () => {
    const ip1Result = limiter.check('192.168.1.1');
    const ip2Result = limiter.check('192.168.1.2');

    expect(ip1Result.allowed).toBe(true);
    expect(ip2Result.allowed).toBe(true);
    expect(ip1Result.remaining).toBe(4);
    expect(ip2Result.remaining).toBe(4);
  });

  it('should reset after window expires', async () => {
    // Use 100ms window for faster test
    const quickLimiter = new RateLimiter(2, 100);

    // Exhaust limit
    quickLimiter.check('test-ip');
    quickLimiter.check('test-ip');
    expect(quickLimiter.check('test-ip').allowed).toBe(false);

    // Wait for window to expire
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Should be allowed again
    const result = quickLimiter.check('test-ip');
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(1);
  });

  it('should provide reset time', () => {
    const result = limiter.check('test-ip');
    expect(result.resetAt).toBeGreaterThan(Date.now());
    expect(result.resetAt).toBeLessThanOrEqual(Date.now() + 1100); // 1 second + buffer
  });

  it('should allow manual reset', () => {
    limiter.check('test-ip');
    limiter.check('test-ip');
    limiter.reset('test-ip');

    const result = limiter.check('test-ip');
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it('should allow clear all', () => {
    limiter.check('ip1');
    limiter.check('ip2');
    limiter.check('ip3');
    limiter.clear();

    const result = limiter.check('ip1');
    expect(result.remaining).toBe(4); // Reset as if never checked
  });
});
