type CacheEntry<T> = {
  data: T
  timestamp: number
  ttl: number
}

const cache = new Map<string, CacheEntry<any>>()

export function setCache<T>(key: string, data: T, ttlSeconds = 300): void {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    ttl: ttlSeconds * 1000,
  })
}

export function getCache<T>(key: string): T | null {
  const entry = cache.get(key)

  if (!entry) {
    return null
  }

  const isExpired = Date.now() - entry.timestamp > entry.ttl

  if (isExpired) {
    cache.delete(key)
    return null
  }

  return entry.data as T
}

export function deleteCache(key: string): void {
  cache.delete(key)
}

export function clearCache(): void {
  cache.clear()
}

export async function getCachedOrFetch<T>(key: string, fetchFn: () => Promise<T>, ttlSeconds = 300): Promise<T> {
  const cached = getCache<T>(key)
  if (cached !== null) {
    return cached
  }

  const data = await fetchFn()
  setCache(key, data, ttlSeconds)
  return data
}
