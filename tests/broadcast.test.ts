import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { AlertSubscriptionStore } from '../src/bot/subscriptionStore.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/server.js';

const env = { NODE_ENV: 'test', ADMIN_API_TOKEN: 'test-admin' };
const app = createApp(loadConfig(env));

it('redirects the short admin URL to the dashboard', async () => {
  await request(app).get('/admin').expect(302).expect('Location', '/admin.html');
});

it.each([
  { title: 'Incomplete' },
  { alertId: '' },
  { alertId: 'cpf-bloqueado', title: 'A', warning: 'B', howToProtect: 'C' },
])('rejects malformed alerts instead of sending another message %j', async (payload) => {
  await request(app).post('/api/alerts/broadcast')
    .set('Authorization', 'Bearer test-admin').send(payload).expect(400);
});

it('counts only accepted requests across all three providers', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-broadcast-'));
  const file = path.join(dir, 'subs.json');
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const store = new AlertSubscriptionStore(file);
    for (const provider of ['meta', 'evolution', 'twilio'] as const) {
      store.subscribe(provider, 'test-recipient');
    }
    const send = (credentials: NodeJS.ProcessEnv) => {
      const server = createApp(loadConfig({ ...env, ALERT_SUBSCRIBERS_FILE: file, ...credentials }));
      return request(server).post('/api/alerts/broadcast')
        .set('Authorization', 'Bearer test-admin').send({ alertId: 'cpf-bloqueado' }).expect(200);
    };
    expect((await send({})).body).toMatchObject({ sent: 0, failed: 3 });
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await send({ EVOLUTION_API_KEY: 'test' })).body).toMatchObject({ sent: 1, failed: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  } finally {
    fetchMock.mockRestore();
    log.mockRestore();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
