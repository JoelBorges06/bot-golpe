import request from 'supertest';
import { beforeEach, expect, it, vi } from 'vitest';
import { handleIncomingMessage } from '../src/bot/messageHandler.js';
import { loadConfig } from '../src/config.js';
import { analyzeWithGemini } from '../src/core/geminiAnalyzer.js';
import { createApp } from '../src/server.js';
import { buildValidPix } from './pixExample.js';

vi.mock('../src/core/geminiAnalyzer.js', () => ({ analyzeWithGemini: vi.fn() }));

const geminiConfig = { apiKey: 'fake', model: 'fake', timeoutMs: 5000 };
const media = { buffer: Buffer.from('x'), mimeType: 'image/png' };
const heard = (fields: object) =>
  vi.mocked(analyzeWithGemini).mockResolvedValue({
    riskLevel: 'low', confidence: 0.9, summary: 'Parece comum.', signals: [], recommendedActions: [], ...fields,
  });
const send = (rawType: 'image' | 'audio', isForwarded = false) =>
  handleIncomingMessage(
    { provider: 'meta', messageId: '1', from: '1', rawType, isForwarded, [rawType]: media },
    { geminiConfig }
  );

beforeEach(() => vi.clearAllMocks());

it('checks the recipient of a Pix code photographed on a screen', async () => {
  const pix = buildValidPix('SOLUCOES DIGITAIS LTDA', 'SAO PAULO', '147.90');
  heard({ imageTranscription: `Receita Federal: pague agora ${pix}` });
  const { analysis, replyText } = await send('image');
  expect(analysis?.riskLevel).toBe('high');
  expect(replyText).toContain('SOLUCOES DIGITAIS LTDA');
});

it('does not call a code tampered when the photo may have been misread', async () => {
  const pix = buildValidPix('PADARIA SAO JOAO', 'CURITIBA', '12.00');
  heard({ imageTranscription: `${pix.slice(0, -4)}FFFF` });
  const { analysis } = await send('image');
  expect(analysis?.payments).toEqual([]);
  expect(analysis?.formattedMessage).not.toContain('alterado ou corrompido');
});

it('gives the emergency steps when the person asks for help by voice', async () => {
  heard({ audioTranscription: 'Moça, eu caí num golpe, fiz um pix pro rapaz' });
  expect((await send('audio')).kind).toBe('emergency');
  expect((await send('audio', true)).kind).toBe('analysis');

  const { body } = await request(createApp(loadConfig({ NODE_ENV: 'test', GEMINI_API_KEY: 'fake' })))
    .post('/api/analyze')
    .attach('audio', Buffer.from('x'), { filename: 'a.ogg', contentType: 'audio/ogg' });
  expect(body.kind).toBe('emergency');
});

it('checks a forwarded text instead of treating it as the person asking for help', async () => {
  const text = 'Fiz um Pix para você por engano, era golpe de outra pessoa, me devolve nesta chave';
  const forward = (isForwarded: boolean) =>
    handleIncomingMessage({ provider: 'meta', messageId: '1', from: '1', rawType: 'text', text, isForwarded });
  expect((await forward(true)).kind).toBe('analysis');
  const own = { provider: 'meta', messageId: '2', from: '1', rawType: 'text', text: 'caí num golpe' } as const;
  expect((await handleIncomingMessage(own)).kind).toBe('emergency');
});
