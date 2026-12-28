import crypto from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/server.js';

function makeTestApp(overrides: Record<string, string> = {}) {
  const cfg = loadConfig({
    NODE_ENV: 'test',
    META_VERIFY_TOKEN: 'meu-token-teste',
    META_APP_SECRET: '',
    GEMINI_API_KEY: '',
    ...overrides,
  });
  return createApp(cfg);
}

describe('HTTP endpoints & WhatsApp webhooks', () => {
  it('returns health status without leaking secrets', async () => {
    const app = makeTestApp({ META_ACCESS_TOKEN: 'segredo-super-privado' });
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.webhooks.meta).toBe('/webhook/meta');
    expect(JSON.stringify(res.body)).not.toContain('segredo-super-privado');
  });

  it('analyzes suspicious text via /api/analyze', async () => {
    const app = makeTestApp();
    const res = await request(app)
      .post('/api/analyze')
      .send({
        text: 'Seu CPF será bloqueado hoje! Pague via Pix em receita-falsa.xyz',
      });

    expect(res.status).toBe(200);
    expect(res.body.riskLevel).toBe('high');
    expect(res.body.formattedMessage).toContain('ALERTA: POSSÍVEL GOLPE');
  });

  it('verifies Meta webhook challenge correctly', async () => {
    const app = makeTestApp();

    const okRes = await request(app)
      .get('/webhook/meta')
      .query({
        'hub.mode': 'subscribe',
        'hub.verify_token': 'meu-token-teste',
        'hub.challenge': '123456789',
      });
    expect(okRes.status).toBe(200);
    expect(okRes.text).toBe('123456789');

    const failRes = await request(app)
      .get('/webhook/meta')
      .query({
        'hub.mode': 'subscribe',
        'hub.verify_token': 'errado',
        'hub.challenge': '123456789',
      });
    expect(failRes.status).toBe(403);
  });

  it('accepts signed Meta POST webhook and rejects invalid signature', async () => {
    const secret = 'app-secret-123';
    const app = makeTestApp({ META_APP_SECRET: secret });

    const payload = {
      object: 'whatsapp_business_account',
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    id: 'wamid.test1',
                    from: '5511999999999',
                    type: 'text',
                    text: { body: 'Oi, ajuda!' },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    const raw = JSON.stringify(payload);
    const validSig =
      'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex');

    const badRes = await request(app)
      .post('/webhook/meta')
      .set('Content-Type', 'application/json')
      .set('x-hub-signature-256', 'sha256=invalido')
      .send(raw);
    expect(badRes.status).toBe(401);

    const goodRes = await request(app)
      .post('/webhook/meta')
      .set('Content-Type', 'application/json')
      .set('x-hub-signature-256', validSig)
      .send(raw);
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.received).toBe(1);
  });

  it('accepts Evolution API webhook and ignores messages sent by the bot itself', async () => {
    const app = makeTestApp({ EVOLUTION_WEBHOOK_SECRET: 'evo-secret' });

    const badAuth = await request(app)
      .post('/webhook/evolution')
      .send({ event: 'messages.upsert', data: { key: { id: '1', remoteJid: '551199@s.whatsapp.net' } } });
    expect(badAuth.status).toBe(401);

    const fromMe = await request(app)
      .post('/webhook/evolution')
      .set('x-webhook-secret', 'evo-secret')
      .send({
        event: 'messages.upsert',
        data: {
          key: { id: 'evo-1', fromMe: true, remoteJid: '5511999999999@s.whatsapp.net' },
          message: { conversation: 'Resposta do bot' },
        },
      });
    expect(fromMe.status).toBe(200);
    expect(fromMe.body.received).toBe(0);

    const incoming = await request(app)
      .post('/webhook/evolution')
      .set('x-webhook-secret', 'evo-secret')
      .send({
        event: 'messages.upsert',
        data: {
          key: { id: 'evo-2', fromMe: false, remoteJid: '5511999999999@s.whatsapp.net' },
          message: { conversation: 'Recebi um link: bit.ly/teste' },
        },
      });
    expect(incoming.status).toBe(200);
    expect(incoming.body.received).toBe(1);
  });

  it('replies with accessible TwiML for Twilio WhatsApp webhook', async () => {
    const app = makeTestApp();

    const res = await request(app)
      .post('/webhook/twilio')
      .type('form')
      .send({
        MessageSid: 'SM123456',
        From: 'whatsapp:+5511999999999',
        Body: 'URGENTE! Seu CPF será bloqueado hoje em 24 horas! Acesse receita-cpf.xyz',
        NumMedia: '0',
      });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/xml');
    expect(res.text).toContain('<Response><Message>');
    expect(res.text).toContain('POSSÍVEL GOLPE');
  });
});
