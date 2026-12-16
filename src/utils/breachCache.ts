/**
 * Bounded FIFO cache pruning for telemetry alert deduplication sets.
 * Keeps the most recently inserted `retainCount` keys whenever size exceeds `maxSize`,
 * preventing active persistent breaches from re-alerting simultaneously.
 */
export function pruneBreachCache(
  cache: Set<string>,
  maxSize = 50,
  retainCount = 25
): number {
  if (cache.size <= maxSize) return 0;
  const targetKeep = Math.max(0, Math.min(retainCount, maxSize));
  const toDeleteCount = cache.size - targetKeep;
  let removed = 0;

  for (const key of cache) {
    if (removed >= toDeleteCount) break;
    cache.delete(key);
    removed += 1;
  }

  return removed;
}
