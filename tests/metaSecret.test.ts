import request from 'supertest';
import { expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/server.js';

it('refuses unsigned Meta messages in production when the app secret is missing', async () => {
  const production = createApp(loadConfig({ NODE_ENV: 'production' }));
  await request(production).post('/webhook/meta').send({ entry: [] }).expect(503);

  const local = createApp(loadConfig({ NODE_ENV: 'test' }));
  await request(local).post('/webhook/meta').send({ entry: [] }).expect(200);
});
