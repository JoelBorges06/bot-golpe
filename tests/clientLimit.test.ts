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

it('explains in Portuguese when the photo is too large', async () => {
  const { status, body } = await request(createApp(loadConfig({ NODE_ENV: 'test', MAX_IMAGE_SIZE_MB: '1' })))
    .post('/api/analyze')
    .attach('image', Buffer.alloc(1024 * 1024 + 1), { filename: 'a.png', contentType: 'image/png' });
  expect(status).toBe(400);
  expect(body.error).toContain('grande demais');
});
