import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class CacheService {
  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
  ) {}

  /**
   * Get cached value
   */
  async get<T>(key: string): Promise<T | null> {
    return (await this.cache.get(key)) as T | null;
  }

  /**
   * Set cache value with TTL (seconds)
   */
  async set(
    key: string,
    value: unknown,
    ttlSeconds = 300,
  ): Promise<void> {
    await this.cache.set(key, value, ttlSeconds * 1000);
  }

  /**
   * Delete a single cache key
   */
  async del(key: string): Promise<void> {
    await this.cache.del(key);
  }


/**
 * Delete cache keys by wildcard pattern (memory store only)
 * Example: customers:list:*
 */
async delByPattern(pattern: string): Promise<void> {
  const keyv: any = this.cache.stores?.[0];

  // Keyv memory store keeps data in _store (Map)
  const map: Map<string, any> | undefined = keyv?._store;

  if (!(map instanceof Map)) return;

  // Convert wildcard to RegExp
  const regex = new RegExp(
    '^' + pattern.replace(/\*/g, '.*') + '$',
  );

    const deletions: Promise<any>[] = [];

  for (const fullKey of map.keys()) {
    // Keyv prefixes keys internally
    const normalizedKey = fullKey.replace(/^keyv:/, '');

    if (regex.test(normalizedKey)) {
      deletions.push(this.cache.del(normalizedKey));
    }
  }

  await Promise.all(deletions);
}
}
