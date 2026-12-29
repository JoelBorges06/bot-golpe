import type { IncomingWhatsAppMessage } from '../core/types.js';

export interface WhatsAppProviderAdapter {
  name: 'meta' | 'evolution' | 'twilio';
  parseWebhook(payload: unknown): IncomingWhatsAppMessage[];
  sendText(to: string, text: string): Promise<void>;
}

/** Tries once more when the network or the provider fails; a refused request (4xx) is final. */
export async function sendWithRetry(
  adapter: Pick<WhatsAppProviderAdapter, 'sendText'>,
  to: string,
  text: string,
  delayMs = 1500
): Promise<void> {
  try {
    await adapter.sendText(to, text);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (/\(4\d\d\)|ausentes/.test(message)) throw error;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    await adapter.sendText(to, text);
  }
}

/**
 * Simple in-memory deduplication to prevent replying twice when a provider
 * retries the same webhook message ID.
 */
export class MessageDeduplicator {
  private readonly seen = new Map<string, number>();

  constructor(private readonly ttlMs = 10 * 60 * 1000, private readonly maxSize = 2000) {}

  isDuplicate(key: string, now = Date.now()): boolean {
    if (!key) return false;
    this.cleanup(now);
    if (this.seen.has(key)) return true;
    this.seen.set(key, now + this.ttlMs);
    return false;
  }

  private cleanup(now: number): void {
    if (this.seen.size <= this.maxSize) return;
    for (const [k, expiresAt] of this.seen.entries()) {
      if (expiresAt <= now) this.seen.delete(k);
    }
    while (this.seen.size > this.maxSize) {
      const oldest = this.seen.keys().next().value;
      if (!oldest) break;
      this.seen.delete(oldest);
    }
  }
}

/**
 * Lightweight fixed-window rate limiter to protect Gemini quota and avoid abuse
 * in public demos/portfolio deployments (no user message content is stored).
 */
export class SimpleRateLimiter {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly maxRequests = 15,
    private readonly windowMs = 60 * 1000,
    private readonly maxKeys = 5000
  ) {}

  allow(key: string, now = Date.now()): boolean {
    if (this.buckets.size > this.maxKeys) {
      for (const [k, b] of this.buckets.entries()) {
        if (b.resetAt <= now) this.buckets.delete(k);
      }
    }
    const existing = this.buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    if (existing.count >= this.maxRequests) {
      return false;
    }
    existing.count += 1;
    return true;
  }
}
