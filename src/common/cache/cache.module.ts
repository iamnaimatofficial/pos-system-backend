import { Global, Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { CacheService } from './cache.service';

/**
 * Global cache module.
 * Registered ONCE and used everywhere.
 */
@Global()
@Module({
  imports: [
    CacheModule.register({
      ttl: 300, // default TTL (seconds) Eg: 5 minutes 
      max: 1000, // max items in cache  Eg: 1000 items
      isGlobal: true,
    }),
  ],
  providers: [CacheService],
  exports: [CacheService],
})
export class GlobalCacheModule {}
