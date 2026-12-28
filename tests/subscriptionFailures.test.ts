import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { handleIncomingMessage } from '../src/bot/messageHandler.js';
import { AlertSubscriptionStore } from '../src/bot/subscriptionStore.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/server.js';

let dir: string;
let file: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alert-store-'));
  file = path.join(dir, 'subs.json');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

function command(subscriptionStore: AlertSubscriptionStore, text: string) {
  return handleIncomingMessage({
    provider: 'meta', from: 'test', messageId: '1', rawType: 'text', text,
  }, { subscriptionStore });
}

function server() {
  return createApp(loadConfig({
    NODE_ENV: 'test', ADMIN_API_TOKEN: 'test-admin', ALERT_SUBSCRIBERS_FILE: file,
    EVOLUTION_API_KEY: 'test',
  }));
}

it('preserves invalid data and suspends broadcasts without stopping the bot', async () => {
  fs.writeFileSync(file, '[{"invalid":true}]');
  const store = new AlertSubscriptionStore(file);
  expect((await command(store, 'ALERTAS')).replyText).toContain('indispon');
  expect(fs.readFileSync(file, 'utf8')).toBe('[{"invalid":true}]');
  const app = server();
  expect((await request(app).get('/health')).body.alertStoreAvailable).toBe(false);
  await request(app).post('/api/alerts/broadcast')
    .set('Authorization', 'Bearer test-admin').send({}).expect(503);
});

it('rolls back failed opt-ins and retries pending cancellations', async () => {
  const store = new AlertSubscriptionStore(file);
  store.subscribe('meta', 'test');
  fs.mkdirSync(file + '.tmp');
  expect((await command(store, 'PARAR')).replyText).toContain('reiniciar');
  expect(store.count()).toBe(0);
  expect((await command(store, 'ALERTAS')).replyText).toContain('novamente');
  expect(store.count()).toBe(0);
  fs.rmdirSync(file + '.tmp');
  expect((await command(store, 'PARAR')).replyText).toContain('desativados');
  expect(new AlertSubscriptionStore(file).count()).toBe(0);
});

it('skips recipients who cancel while a broadcast is in progress', async () => {
  const store = new AlertSubscriptionStore(file);
  store.subscribe('evolution', 'first');
  store.subscribe('evolution', 'second@s.whatsapp.net');
  const app = server();
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}')).mockImplementationOnce(async () => {
    await request(app).post('/webhook/evolution').send({
      event: 'messages.upsert',
      data: { key: { remoteJid: 'second@s.whatsapp.net', fromMe: false, id: 'cancel' },
        message: { conversation: 'PARAR' }, messageType: 'conversation' },
    });
    return new Response('{}');
  });
  const response = await request(app).post('/api/alerts/broadcast')
    .set('Authorization', 'Bearer test-admin').send({}).expect(200);
  expect(response.body).toMatchObject({ sent: 1, skipped: 1, failed: 0 });
  // One alert and one cancellation confirmation.
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
