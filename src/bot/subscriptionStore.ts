import fs from 'node:fs';
import path from 'node:path';

export interface AlertSubscriber {
  provider: 'meta' | 'evolution' | 'twilio';
  recipient: string;
  subscribedAt: string;
}

/**
 * Registry for opt-in educational scam alerts.
 * Stores ONLY the technical recipient handle required to deliver opted-in alerts
 * (never stores message contents, photos, audio, or personal data).
 * When `persistPath` is provided, saves/loads atomically from that JSON file.
 */
export class AlertSubscriptionStore {
  private readonly subscribers = new Map<string, AlertSubscriber>();
  private readonly persistPath?: string;

  constructor(persistPath?: string) {
    const trimmed = persistPath?.trim();
    this.persistPath = trimmed ? path.resolve(trimmed) : undefined;
    if (this.persistPath) {
      this.loadFromDisk();
    }
  }

  private keyFor(provider: AlertSubscriber['provider'], recipient: string): string {
    return `${provider}:${recipient}`;
  }

  private loadFromDisk(): void {
    if (!this.persistPath || !fs.existsSync(this.persistPath)) return;
    try {
      const raw = fs.readFileSync(this.persistPath, 'utf-8');
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return;
      for (const item of parsed) {
        if (
          item &&
          typeof item === 'object' &&
          ('provider' in item) &&
          ('recipient' in item) &&
          (item.provider === 'meta' || item.provider === 'evolution' || item.provider === 'twilio') &&
          typeof item.recipient === 'string' &&
          item.recipient.trim()
        ) {
          this.subscribers.set(this.keyFor(item.provider, item.recipient), {
            provider: item.provider,
            recipient: item.recipient,
            subscribedAt:
              typeof (item as AlertSubscriber).subscribedAt === 'string'
                ? (item as AlertSubscriber).subscribedAt
                : new Date().toISOString(),
          });
        }
      }
    } catch (error) {
      console.warn(
        '[subscriptions] Não foi possível carregar arquivo de inscritos; iniciando vazio.',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  private saveToDisk(): void {
    if (!this.persistPath) return;
    try {
      const dir = path.dirname(this.persistPath);
      fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${this.persistPath}.tmp`;
      const payload = JSON.stringify(Array.from(this.subscribers.values()), null, 2);
      fs.writeFileSync(tmpPath, payload, 'utf-8');
      fs.renameSync(tmpPath, this.persistPath);
    } catch (error) {
      console.warn(
        '[subscriptions] Não foi possível salvar arquivo de inscritos:',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  subscribe(provider: AlertSubscriber['provider'], recipient: string): boolean {
    const key = this.keyFor(provider, recipient);
    const alreadyExists = this.subscribers.has(key);
    this.subscribers.set(key, {
      provider,
      recipient,
      subscribedAt: new Date().toISOString(),
    });
    this.saveToDisk();
    return !alreadyExists;
  }

  unsubscribe(provider: AlertSubscriber['provider'], recipient: string): boolean {
    const removed = this.subscribers.delete(this.keyFor(provider, recipient));
    if (removed) this.saveToDisk();
    return removed;
  }

  isSubscribed(provider: AlertSubscriber['provider'], recipient: string): boolean {
    return this.subscribers.has(this.keyFor(provider, recipient));
  }

  list(provider?: AlertSubscriber['provider']): AlertSubscriber[] {
    const all = Array.from(this.subscribers.values());
    return provider ? all.filter((s) => s.provider === provider) : all;
  }

  count(): number {
    return this.subscribers.size;
  }

  isPersistent(): boolean {
    return Boolean(this.persistPath);
  }
}
