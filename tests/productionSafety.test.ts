import request from 'supertest';
import { beforeEach, expect, it, vi } from 'vitest';
import { loadConfig } from '../src/config.js';
import { analyzeWithGemini } from '../src/core/geminiAnalyzer.js';
import { createApp } from '../src/server.js';

vi.mock('../src/core/geminiAnalyzer.js', () => ({ analyzeWithGemini: vi.fn() }));
const ai = vi.mocked(analyzeWithGemini);
beforeEach(() => ai.mockReset());

it.each(['meta', 'evolution', 'twilio'])('refuses %s messages in production without a secret', async (provider) => {
  const production = createApp(loadConfig({ NODE_ENV: 'production' }));
  await request(production).post(`/webhook/${provider}`).send({ entry: [] }).expect(503);

  const local = createApp(loadConfig({ NODE_ENV: 'test' }));
  await request(local).post(`/webhook/${provider}`).send({ entry: [] }).expect(200);
});

it('treats "pendente" as a missing secret', async () => {
  const app = createApp(
    loadConfig({ NODE_ENV: 'production', GEMINI_API_KEY: 'pendente', META_APP_SECRET: ' Pendente ' })
  );
  const { body } = await request(app).get('/health');

  expect(body).toMatchObject({ aiEnabled: false, aiStatus: 'disabled', aiModel: null });
  await request(app).post('/webhook/meta').send({ entry: [] }).expect(503);
});

it('reports whether the AI is really answering', async () => {
  const app = createApp(loadConfig({ NODE_ENV: 'test', GEMINI_API_KEY: 'fake-test-key' }));
  const status = async () => (await request(app).get('/health')).body.aiStatus;
  const analyze = () => request(app).post('/api/analyze').send({ text: 'Domingo tem almoço em família.' });
  expect(await status()).toBe('untested');

  ai.mockRejectedValueOnce(Object.assign(new Error('invalid key'), { status: 400 }));
  await analyze();
  expect(await status()).toBe('failing');

  ai.mockResolvedValueOnce({ riskLevel: 'low', confidence: 0.9, summary: 'Convite.', signals: [], recommendedActions: [] });
  await analyze();
  expect(await status()).toBe('ok');
});
