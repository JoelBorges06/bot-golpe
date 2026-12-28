import fs from 'node:fs';
import path from 'node:path';

import { z } from 'zod';

const subscriberSchema = z.object({
  provider: z.enum(['meta', 'evolution', 'twilio']),
  recipient: z.string().trim().min(1),
  subscribedAt: z.string().default(() => new Date().toISOString()),
});

export type AlertSubscriber = z.infer<typeof subscriberSchema>;

export class AlertSubscriptionStore {
  private readonly subscribers = new Map<string, AlertSubscriber>();
  private readonly persistPath?: string;
  private loadFailed = false;
  private pendingRemoval = false;

  constructor(persistPath?: string) {
    if (!persistPath?.trim()) return;
    this.persistPath = path.resolve(persistPath.trim());
    try {
      const rows = subscriberSchema.array().parse(JSON.parse(fs.readFileSync(this.persistPath, 'utf8')));
      for (const row of rows) {
        this.subscribers.set(this.keyFor(row.provider, row.recipient), row);
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
      this.loadFailed = true;
      console.error('[subscriptions] Leitura inválida. Alterações e disparos suspensos.');
    }
  }

  private keyFor(provider: AlertSubscriber['provider'], recipient: string): string {
    return provider + ':' + recipient;
  }

  isAvailable(): boolean {
    return !this.loadFailed;
  }

  private saveToDisk(): void {
    if (!this.persistPath) return;
    if (this.loadFailed) throw new Error('Cadastro indisponível');
    fs.mkdirSync(path.dirname(this.persistPath), { recursive: true });
    const tmp = this.persistPath + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.list(), null, 2), { mode: 0o600 });
    fs.renameSync(tmp, this.persistPath);
    this.pendingRemoval = false;
  }

  subscribe(provider: AlertSubscriber['provider'], recipient: string): boolean {
    const key = this.keyFor(provider, recipient);
    if (this.subscribers.has(key)) return false;
    this.subscribers.set(key, { provider, recipient, subscribedAt: new Date().toISOString() });
    try {
      this.saveToDisk();
    } catch (error) {
      this.subscribers.delete(key);
      throw error;
    }
    return true;
  }

  unsubscribe(provider: AlertSubscriber['provider'], recipient: string): boolean {
    if (this.loadFailed) throw new Error('Cadastro indisponível');
    const removed = this.subscribers.delete(this.keyFor(provider, recipient));
    // Keep opt-outs active in memory and retry the write even on repeated PARAR.
    if (removed) this.pendingRemoval = true;
    if (this.pendingRemoval) this.saveToDisk();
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
