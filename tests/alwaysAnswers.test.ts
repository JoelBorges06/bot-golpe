import request from 'supertest';
import { afterEach, expect, it, vi } from 'vitest';
import * as handler from '../src/bot/messageHandler.js';
import { loadConfig } from '../src/config.js';
import { EvolutionWhatsAppAdapter } from '../src/providers/evolution.js';
import { MetaWhatsAppAdapter } from '../src/providers/meta.js';
import { sendWithRetry } from '../src/providers/types.js';
import { createApp } from '../src/server.js';

afterEach(() => vi.restoreAllMocks());

const meta = new MetaWhatsAppAdapter({
  verifyToken: '', accessToken: '', phoneNumberId: '', graphApiVersion: 'v22.0', maxImageSizeBytes: 1,
});
const payload = (...messages: object[]) => ({ entry: [{ changes: [{ value: { messages } }] }] });
const text = (id: string) => ({ id, from: '55', type: 'text', text: { body: 'Oi' } });

it('ignores emoji reactions and reads a picture sent as a file', () => {
  const parsed = meta.parseWebhook(payload(
    { id: '1', from: '55', type: 'reaction' },
    { id: '2', from: '55', type: 'document', document: { id: 'd', mime_type: 'image/png', caption: 'é golpe?' } },
    { id: '3', from: '55', type: 'document', document: { id: 'd', mime_type: 'application/pdf' } }
  ));
  expect(parsed.map((m) => [m.messageId, m.rawType])).toEqual([['2', 'image'], ['3', 'unsupported']]);
});

it('reads Evolution chats with disappearing messages and ignores reactions and status', () => {
  const evolution = new EvolutionWhatsAppAdapter({ apiUrl: '', apiKey: '', instance: '', maxImageSizeBytes: 1 });
  const parse = (message: object, remoteJid = '55@s.whatsapp.net') =>
    evolution.parseWebhook({ data: { key: { id: '1', remoteJid }, message } });
  expect(parse({ ephemeralMessage: { message: { conversation: 'Oi' } } })[0]?.text).toBe('Oi');
  expect(parse({ reactionMessage: {} })).toEqual([]);
  expect(parse({ conversation: 'x' }, 'status@broadcast')).toEqual([]);
});

it('answers even when the analysis breaks', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(handler, 'handleIncomingMessage').mockRejectedValue(new Error('boom'));
  const sent = vi.spyOn(MetaWhatsAppAdapter.prototype, 'sendText').mockResolvedValue();
  await request(createApp(loadConfig({ NODE_ENV: 'test' }))).post('/webhook/meta').send(payload(text('1')));
  await vi.waitFor(() => expect(sent).toHaveBeenCalledOnce());
  expect(sent.mock.calls[0]?.[1]).toContain('não pague, não clique');
});

it('explains once when someone sends too many messages', async () => {
  const sent = vi.spyOn(MetaWhatsAppAdapter.prototype, 'sendText').mockResolvedValue();
  const many = Array.from({ length: 20 }, (_, i) => text(String(i)));
  await request(createApp(loadConfig({ NODE_ENV: 'test' }))).post('/webhook/meta').send(payload(...many));
  await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(16));
  expect(sent.mock.calls.filter(([, reply]) => reply.includes('muitas mensagens'))).toHaveLength(1);
});

it('sends again after a temporary failure, but not after a refusal', async () => {
  const flaky = vi.fn().mockRejectedValueOnce(new Error('Meta sendText failed (503)')).mockResolvedValue(undefined);
  await sendWithRetry({ sendText: flaky }, '55', 'oi', 0);
  expect(flaky).toHaveBeenCalledTimes(2);

  const refused = vi.fn().mockRejectedValue(new Error('Meta sendText failed (401)'));
  await expect(sendWithRetry({ sendText: refused }, '55', 'oi', 0)).rejects.toThrow();
  expect(refused).toHaveBeenCalledOnce();
});
