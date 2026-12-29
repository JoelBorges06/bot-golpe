import request from 'supertest';
import { expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/server.js';

const app = createApp(loadConfig({ NODE_ENV: 'test' }));

it('protects the page from outside scripts and from being shown inside another site', async () => {
  const { headers } = await request(app).get('/');
  expect(headers['content-security-policy']).toContain("default-src 'self'");
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['x-powered-by']).toBeUndefined();
});

it('explains a wrong address in Portuguese', async () => {
  const page = await request(app).get('/nao-existe').set('Accept', 'text/html');
  expect(page.status).toBe(404);
  expect(page.text).toContain('Esta página não existe');
  const api = await request(app).post('/api/nao-existe').send({});
  expect(api.status).toBe(404);
  expect(api.body.error).toBe('Endereço não encontrado.');
});
