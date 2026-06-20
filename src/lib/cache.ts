import { createClient, RedisClientType } from 'redis';

// Redis TTL: 6 hours = 21600 seconds
const DEFAULT_TTL_SECONDS = 6 * 60 * 60; // 6 hours
const REDIS_ENABLED = !!process.env.REDIS_URL;

// For local development: in-memory fallback cache (when REDIS_URL not set)
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}
const memoryStore = new Map<string, CacheEntry<unknown>>();

let redisClient: RedisClientType | null = null;
let redisConnected = false;

/**
 * Initialize Redis client (async, called on demand).
 * Falls back to memory cache if REDIS_URL not set or connection fails.
 */
async function ensureRedis(): Promise<RedisClientType | null> {
  if (!REDIS_ENABLED) return null;

  if (redisClient && redisConnected) {
    return redisClient;
  }

  try {
    if (!redisClient) {
      redisClient = createClient({
        url: process.env.REDIS_URL,
      });
      
      redisClient.on('error', (err) => {
        console.error('Redis client error:', err);
        redisConnected = false;
      });

      await redisClient.connect();
      redisConnected = true;
      console.log('✓ Redis connected');
    }
    return redisClient;
  } catch (err) {
    console.warn('Redis connection failed, using memory cache:', err);
    redisConnected = false;
    return null;
  }
}

/**
 * Build a stable cache key from arbitrary parts (order-insensitive for arrays).
 */
export function makeCacheKey(...parts: Array<string | string[]>): string {
  const normalized = parts.map(p =>
    Array.isArray(p) ? p.sort().join('|') : p
  );
  return normalized.join(':');
}

/**
 * Get cached value. Tries Redis first, falls back to memory.
 */
export async function getCached<T>(key: string): Promise<T | undefined> {
  try {
    const redis = await ensureRedis();
    if (redis && redisConnected) {
      const json = await redis.get(key);
      if (json) {
        return JSON.parse(json) as T;
      }
    }
  } catch (err) {
    console.warn('Redis get failed:', err);
  }

  // Fallback to memory cache
  const entry = memoryStore.get(key) as CacheEntry<T> | undefined;
  if (entry && entry.expiresAt > Date.now()) {
    return entry.value;
  }
  if (entry) {
    memoryStore.delete(key); // Clean up expired
  }
  return undefined;
}

/**
 * Set cached value. Tries Redis first, falls back to memory.
 */
export async function setCached<T>(
  key: string,
  value: T,
  ttlSeconds = DEFAULT_TTL_SECONDS
): Promise<void> {
  try {
    const redis = await ensureRedis();
    if (redis && redisConnected) {
      await redis.setEx(key, ttlSeconds, JSON.stringify(value));
      return;
    }
  } catch (err) {
    console.warn('Redis set failed:', err);
  }

  // Fallback to memory cache
  memoryStore.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

/**
 * Clear all cache (memory + Redis).
 */
export async function clearCache(): Promise<void> {
  try {
    const redis = await ensureRedis();
    if (redis && redisConnected) {
      await redis.flushDb();
    }
  } catch (err) {
    console.warn('Redis clear failed:', err);
  }
  memoryStore.clear();
}

/**
 * Disconnect Redis on shutdown (optional).
 */
export async function closeRedis(): Promise<void> {
  if (redisClient && redisConnected) {
    try {
      await redisClient.disconnect();
      redisConnected = false;
    } catch (err) {
      console.warn('Redis disconnect failed:', err);
    }
  }
}
