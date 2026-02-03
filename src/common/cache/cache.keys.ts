/**
 * Centralized cache keys.
 * NEVER hardcode cache keys in services.
 * This avoids typos, mismatches & broken invalidation.
 */
export const CacheKeys = {
  customer: (id: string) => `customer:${id}`,
  customersList: (query: unknown) =>
    `customers:list:${JSON.stringify(query)}`,

  user: (id: string) => `user:${id}`,
  usersList: (query: unknown) =>
    `users:list:${JSON.stringify(query)}`,
};
