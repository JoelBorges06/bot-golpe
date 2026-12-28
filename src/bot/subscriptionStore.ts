export interface AlertSubscriber {
  provider: 'meta' | 'evolution' | 'twilio';
  recipient: string;
  subscribedAt: string;
}

/**
 * In-memory opt-in registry for proactive educational scam alerts.
 * Stores ONLY the technical recipient handle required to deliver opted-in alerts
 * (never stores message contents, photos, audio, or personal data).
 * Note: For multi-instance or persistent production deploys, back this with SQLite/Redis/Postgres.
 */
export class AlertSubscriptionStore {
  private readonly subscribers = new Map<string, AlertSubscriber>();

  private keyFor(provider: AlertSubscriber['provider'], recipient: string): string {
    return `${provider}:${recipient}`;
  }

  subscribe(provider: AlertSubscriber['provider'], recipient: string): boolean {
    const key = this.keyFor(provider, recipient);
    const alreadyExists = this.subscribers.has(key);
    this.subscribers.set(key, {
      provider,
      recipient,
      subscribedAt: new Date().toISOString(),
    });
    return !alreadyExists;
  }

  unsubscribe(provider: AlertSubscriber['provider'], recipient: string): boolean {
    return this.subscribers.delete(this.keyFor(provider, recipient));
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
}
