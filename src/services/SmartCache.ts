import { APICallLogger } from './APICallLogger';

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccessed: number;
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  totalEntries: number;
  memoryUsage: number;
}

export class SmartCache {
  private static instance: SmartCache;
  private cache = new Map<string, CacheEntry<any>>();
  private stats: CacheStats = {
    hits: 0,
    misses: 0,
    hitRate: 0,
    totalEntries: 0,
    memoryUsage: 0
  };
  private logger = APICallLogger.getInstance();
  
  // Cache TTL configurations (in milliseconds)
  private readonly TTL_CONFIG = {
    video_details: 30 * 60 * 1000, // 30 minutes
    channel_details: 60 * 60 * 1000, // 1 hour
    search_results: 15 * 60 * 1000, // 15 minutes
    channel_videos: 20 * 60 * 1000, // 20 minutes
  };

  private readonly MAX_CACHE_SIZE = 1000; // Maximum number of entries
  private readonly CLEANUP_INTERVAL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    // Start periodic cleanup
    setInterval(() => this.cleanup(), this.CLEANUP_INTERVAL);
  }

  static getInstance(): SmartCache {
    if (!SmartCache.instance) {
      SmartCache.instance = new SmartCache();
    }
    return SmartCache.instance;
  }

  private generateKey(type: string, params: Record<string, any>): string {
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}:${params[key]}`)
      .join('|');
    return `${type}:${sortedParams}`;
  }

  private getTTL(type: string): number {
    return this.TTL_CONFIG[type as keyof typeof this.TTL_CONFIG] || 15 * 60 * 1000;
  }

  async get<T>(type: string, params: Record<string, any>): Promise<T | null> {
    const key = this.generateKey(type, params);
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      this.updateHitRate();
      return null;
    }

    const now = Date.now();
    
    // Check if entry is expired
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      this.updateHitRate();
      return null;
    }

    // Update access statistics
    entry.accessCount++;
    entry.lastAccessed = now;
    this.stats.hits++;
    this.updateHitRate();

    // Log cache hit for analytics
    await this.logger.logCall({
      endpoint: `/cache/${type}`,
      quota_cost: 0, // Cache hits don't use quota
      function_name: 'SmartCache.get',
      success: true,
      request_params: params,
      response_time_ms: 1 // Cache access is very fast
    });

    return entry.data;
  }

  async set<T>(type: string, params: Record<string, any>, data: T): Promise<void> {
    const key = this.generateKey(type, params);
    const now = Date.now();
    const ttl = this.getTTL(type);

    // Implement cache eviction if at capacity
    if (this.cache.size >= this.MAX_CACHE_SIZE) {
      this.evictLeastRecentlyUsed();
    }

    const entry: CacheEntry<T> = {
      data,
      timestamp: now,
      ttl,
      accessCount: 1,
      lastAccessed: now
    };

    this.cache.set(key, entry);
    this.updateStats();
  }

  private evictLeastRecentlyUsed(): void {
    let oldestKey = '';
    let oldestTime = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  private cleanup(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => this.cache.delete(key));
    this.updateStats();

    if (keysToDelete.length > 0) {
      console.log(`🧹 SmartCache: Cleaned up ${keysToDelete.length} expired entries`);
    }
  }

  private updateHitRate(): void {
    const total = this.stats.hits + this.stats.misses;
    this.stats.hitRate = total > 0 ? this.stats.hits / total : 0;
  }

  private updateStats(): void {
    this.stats.totalEntries = this.cache.size;
    this.stats.memoryUsage = this.estimateMemoryUsage();
  }

  private estimateMemoryUsage(): number {
    // Rough estimation of memory usage in bytes
    let totalSize = 0;
    for (const [key, entry] of this.cache.entries()) {
      totalSize += key.length * 2; // UTF-16 characters
      totalSize += JSON.stringify(entry.data).length * 2;
      totalSize += 64; // Overhead for entry metadata
    }
    return totalSize;
  }

  getStats(): CacheStats {
    return { ...this.stats };
  }

  clear(): void {
    this.cache.clear();
    this.stats = {
      hits: 0,
      misses: 0,
      hitRate: 0,
      totalEntries: 0,
      memoryUsage: 0
    };
  }

  // Stale-while-revalidate pattern
  async getWithRevalidation<T>(
    type: string, 
    params: Record<string, any>, 
    fetchFunction: () => Promise<T>
  ): Promise<T> {
    const key = this.generateKey(type, params);
    const entry = this.cache.get(key);
    const now = Date.now();

    if (entry) {
      const age = now - entry.timestamp;
      const staleThreshold = entry.ttl * 0.8; // Consider stale at 80% of TTL

      if (age < staleThreshold) {
        // Fresh data - return immediately
        entry.accessCount++;
        entry.lastAccessed = now;
        this.stats.hits++;
        this.updateHitRate();
        return entry.data;
      } else if (age < entry.ttl) {
        // Stale but not expired - return stale data and revalidate in background
        entry.accessCount++;
        entry.lastAccessed = now;
        this.stats.hits++;
        this.updateHitRate();

        // Revalidate in background
        fetchFunction().then(freshData => {
          this.set(type, params, freshData);
        }).catch(error => {
          console.warn('Background revalidation failed:', error);
        });

        return entry.data;
      }
    }

    // No cache or expired - fetch fresh data
    this.stats.misses++;
    this.updateHitRate();
    
    const freshData = await fetchFunction();
    await this.set(type, params, freshData);
    return freshData;
  }

  // Get cache entries by pattern (for debugging/monitoring)
  getEntriesByPattern(pattern: string): Array<{key: string, entry: CacheEntry<any>}> {
    const results: Array<{key: string, entry: CacheEntry<any>}> = [];
    const regex = new RegExp(pattern);

    for (const [key, entry] of this.cache.entries()) {
      if (regex.test(key)) {
        results.push({ key, entry });
      }
    }

    return results;
  }

  // Preload cache with commonly accessed data
  async preload(type: string, paramsList: Array<Record<string, any>>, fetchFunction: (params: Record<string, any>) => Promise<any>): Promise<void> {
    const promises = paramsList.map(async (params) => {
      const key = this.generateKey(type, params);
      if (!this.cache.has(key)) {
        try {
          const data = await fetchFunction(params);
          await this.set(type, params, data);
        } catch (error) {
          console.warn(`Failed to preload cache for ${key}:`, error);
        }
      }
    });

    await Promise.all(promises);
    console.log(`📦 SmartCache: Preloaded ${paramsList.length} entries for ${type}`);
  }
}