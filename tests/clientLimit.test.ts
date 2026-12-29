import request from 'supertest';
import { afterEach, expect, it, vi } from 'vitest';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/server.js';

afterEach(() => vi.unstubAllEnvs());

async function statuses() {
  const app = createApp(loadConfig({ NODE_ENV: 'test' }));
  const send = (ip: string) =>
    request(app).post('/api/analyze').set('cf-connecting-ip', ip).send({ text: 'dica' }).then((r) => r.status);
  for (let i = 0; i < 15; i++) await send('203.0.113.1');
  return [await send('203.0.113.1'), await send('203.0.113.2')];
}

it('limits each visitor separately on Render', async () => {
  vi.stubEnv('RENDER', 'true');
  expect(await statuses()).toEqual([429, 200]);
});

it('ignores the header outside Render, where anyone could forge it', async () => {
  vi.stubEnv('RENDER', '');
  expect(await statuses()).toEqual([429, 429]);
});
