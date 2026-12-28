import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { AlertSubscriptionStore } from '../src/bot/subscriptionStore.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/server.js';

describe('subscription persistence and admin panel endpoints', () => {
  it('persists opted-in subscribers to JSON file and reloads them cleanly', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-golpe-subs-'));
    const filePath = path.join(tmpDir, 'subscribers.json');

    try {
      const store1 = new AlertSubscriptionStore(filePath);
      expect(store1.isPersistent()).toBe(true);
      expect(store1.subscribe('meta', '5511999991111')).toBe(true);
      expect(store1.subscribe('meta', '5511999991111')).toBe(false);
      expect(store1.count()).toBe(1);

      const store2 = new AlertSubscriptionStore(filePath);
      expect(store2.isSubscribed('meta', '5511999991111')).toBe(true);
      expect(store2.count()).toBe(1);

      store2.unsubscribe('meta', '5511999991111');
      const store3 = new AlertSubscriptionStore(filePath);
      expect(store3.count()).toBe(0);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('serves /api/alerts/catalog, /admin.html, and reports persistence mode in /health', async () => {
    const app = createApp(loadConfig({ NODE_ENV: 'test' }));

    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.alertPersistence).toBe('memory');

    const catalog = await request(app).get('/api/alerts/catalog');
    expect(catalog.status).toBe(200);
    expect(Array.isArray(catalog.body.alerts)).toBe(true);
    expect(catalog.body.alerts.length).toBeGreaterThanOrEqual(5);
    expect(catalog.body.alerts[0].formattedMessage).toContain('ALERTA É GOLPE?');

    const adminPage = await request(app).get('/admin.html');
    expect(adminPage.status).toBe(200);
    expect(adminPage.text).toContain('Painel de Alertas');
  });
});
