// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 RUN1-CS

type RateLimitResult = {
  limited: boolean;
  retryAfterSeconds?: number;
};

const maxTrackedClients = 10_000;

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const clients = new Map<string, { count: number; resetAt: number }>();

  return (clientKey: string, now = Date.now()): RateLimitResult => {
    if (maxRequests === 0) return { limited: false };

    const current = clients.get(clientKey);
    if (current && current.resetAt > now) {
      if (current.count >= maxRequests) {
        return {
          limited: true,
          retryAfterSeconds: Math.max(
            1,
            Math.ceil((current.resetAt - now) / 1000),
          ),
        };
      }
      current.count += 1;
      return { limited: false };
    }

    clients.delete(clientKey);
    if (clients.size >= maxTrackedClients) {
      for (const [key, entry] of clients) {
        if (entry.resetAt <= now) clients.delete(key);
      }
      while (clients.size >= maxTrackedClients) {
        const oldestKey = clients.keys().next().value;
        if (oldestKey === undefined) break;
        clients.delete(oldestKey);
      }
    }
    clients.set(clientKey, { count: 1, resetAt: now + windowMs });
    return { limited: false };
  };
}
