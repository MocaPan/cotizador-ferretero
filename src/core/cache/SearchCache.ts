interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export class SearchCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;

  constructor(ttlMinutes = 12, maxEntries = 100) {
    this.ttlMs = ttlMinutes * 60 * 1000;
    this.maxEntries = maxEntries;
  }

  private normalizeKey(query: string): string {
    return query.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  get(query: string): T | null {
    const key = this.normalizeKey(query);
    const entry = this.store.get(key);

    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.data;
  }

  set(query: string, data: T): void {
    const key = this.normalizeKey(query);

    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      data,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  clear(): void {
    this.store.clear();
  }
}