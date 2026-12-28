import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { handleIncomingMessage } from '../src/bot/messageHandler.js';
import { AlertSubscriptionStore } from '../src/bot/subscriptionStore.js';
import { loadConfig } from '../src/config.js';
import { formatAlertMessage, getTipOfDay } from '../src/core/alerts.js';
import { createApp } from '../src/server.js';

describe('alerts, opt-in/opt-out, and family guide', () => {
  it('supports opting in and out explicitly without storing message text', async () => {
    const store = new AlertSubscriptionStore();

    const optIn = await handleIncomingMessage(
      {
        provider: 'meta',
        messageId: 'al-1',
        from: '5511988887777',
        text: 'ALERTAS',
        rawType: 'text',
      },
      { subscriptionStore: store }
    );
    expect(optIn.kind).toBe('alerts');
    expect(optIn.replyText).toContain('Alertas de proteção ativados');
    expect(store.isSubscribed('meta', '5511988887777')).toBe(true);
    expect(store.count()).toBe(1);

    const optOut = await handleIncomingMessage(
      {
        provider: 'meta',
        messageId: 'al-2',
        from: '5511988887777',
        text: 'PARAR',
        rawType: 'text',
      },
      { subscriptionStore: store }
    );
    expect(optOut.kind).toBe('alerts');
    expect(optOut.replyText).toContain('Alertas desativados');
    expect(store.isSubscribed('meta', '5511988887777')).toBe(false);
    expect(store.count()).toBe(0);
  });

  it('serves daily tip and family support guide commands', async () => {
    const tipRes = await handleIncomingMessage({
      provider: 'meta',
      messageId: 'tip-1',
      from: '5511988887777',
      text: 'DICA',
      rawType: 'text',
    });
    expect(tipRes.kind).toBe('tip');
    expect(tipRes.replyText).toContain('ALERTA É GOLPE?');

    const familyRes = await handleIncomingMessage({
      provider: 'meta',
      messageId: 'fam-1',
      from: '5511988887777',
      text: 'FAMILIAR',
      rawType: 'text',
    });
    expect(familyRes.kind).toBe('family');
    expect(familyRes.replyText).toContain('Rede de Apoio Familiar');

    const tip = getTipOfDay(new Date('2026-12-28T12:00:00Z'));
    expect(formatAlertMessage(tip)).toContain(tip.title);
  });

  it('protects /api/alerts/broadcast and serves /api/alerts/tip and PWA manifest', async () => {
    const unconfiguredApp = createApp(loadConfig({ NODE_ENV: 'test', ADMIN_API_TOKEN: '' }));
    const blocked = await request(unconfiguredApp).post('/api/alerts/broadcast').send({});
    expect(blocked.status).toBe(503);

    const app = createApp(loadConfig({ NODE_ENV: 'test', ADMIN_API_TOKEN: 'segredo-admin-123' }));
    const unauth = await request(app).post('/api/alerts/broadcast').send({});
    expect(unauth.status).toBe(401);

    const okBroadcast = await request(app)
      .post('/api/alerts/broadcast')
      .set('Authorization', 'Bearer segredo-admin-123')
      .send({ alertId: 'cpf-bloqueado' });
    expect(okBroadcast.status).toBe(200);
    expect(okBroadcast.body.alertId).toBe('cpf-bloqueado');
    expect(okBroadcast.body.totalSubscribers).toBe(0);

    const tipApi = await request(app).get('/api/alerts/tip');
    expect(tipApi.status).toBe(200);
    expect(tipApi.body.totalCatalog).toBeGreaterThanOrEqual(5);

    const analyzeTip = await request(app).post('/api/analyze').send({ text: 'DICA' });
    expect(analyzeTip.status).toBe(200);
    expect(analyzeTip.body.kind).toBe('tip');

    const manifest = await request(app).get('/manifest.webmanifest');
    expect(manifest.status).toBe(200);
    expect(manifest.text).toContain('share_target');
  });
});
