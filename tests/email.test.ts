import { OAuth2Client } from 'google-auth-library';
import { isGoogleAccount } from '../src/core/googleIdentity.js';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../src/config.js';
import { analyzeEmail, emailSchema, splitForwardedEmail } from '../src/core/email.js';
import { createApp } from '../src/server.js';
import cases from './cases/emails.json';

const email = (input: object) => analyzeEmail(emailSchema.parse({ from: 'ana@gmail.com', ...input }));
const forward = (from: string, body: string, note = '') =>
  `${note}\n\n---------- Forwarded message ---------\nDe: ${from}\nDate: seg., 28 de dez. de 2026\nSubject: Aviso\nTo: <ana@gmail.com>\n\n${body}`;

describe('forwarded e-mail', () => {
  it.each([
    ['Gmail', forward('Banco <aviso@banco.com>', 'Olá')],
    ['Outlook', 'veja\r\n\r\nDe: Banco <aviso@banco.com>\r\nEnviado: segunda-feira\r\nPara: ana@gmail.com\r\nAssunto: Aviso\r\n\r\nOlá'],
    ['iPhone', 'Início da mensagem encaminhada:\n\n> De: Banco <aviso@banco.com>\n> Data: 28 de dezembro\n> Para: ana@gmail.com\n>\n> Olá'],
  ])('reads the original sender from %s and drops the recipient', (_name, text) => {
    const parts = splitForwardedEmail(text);
    expect(parts).toMatchObject({ senderName: 'Banco', senderAddress: 'aviso@banco.com' });
    expect(parts.forwarded).toContain('Olá');
    expect(parts.forwarded).not.toContain('ana@gmail.com');
  });

  it('warns when a free address claims to be a bank', async () => {
    const reply = await email({ text: forward('"Itaú Segurança" <itau.aviso@gmail.com>', 'Veja o comunicado.') });
    expect(reply.analysis?.riskLevel).toBe('high');
    expect(reply.replyText).toContain('Remetente diferente');
  });

  it('does not flag the official sender or an ordinary newsletter', async () => {
    const bank = await email({ text: forward('Nubank <todomundo@nubank.com.br>', 'Sua fatura fechou. Veja no aplicativo.') });
    const store = await email({
      text: forward('Loja <oi@loja.com.br>', 'Novidades da semana: https://click.email.loja.com.br/a'),
      html: '<a href="https://click.email.loja.com.br/a">Ver novidades</a>',
    });
    expect([bank.analysis?.riskLevel, store.analysis?.riskLevel]).toEqual(['low', 'low']);
  });

  it('finds a link that shows one address and opens another', async () => {
    const reply = await email({
      text: forward('Aviso <a@empresa.com>', 'Entre em www.itau.com.br'),
      html: '<p>Entre em <a href="https://pagina-aviso.com/x"><b>www.itau.com.br</b></a></p>',
    });
    expect(reply.analysis?.riskLevel).toBe('high');
    expect(reply.replyText).toContain('pagina-aviso.com');
  });

  it('warns about risky attachments even without text', async () => {
    const reply = await email({ attachments: ['boleto.pdf.exe'] });
    expect(reply.analysis?.riskLevel).toBe('high');
    expect(reply.replyText).toContain('não abro anexos');
  });

  it('uses only the person\'s own words for emergencies', async () => {
    const own = await email({ text: forward('X <x@x.com>', 'Oferta', 'Já paguei o boleto e era golpe') });
    const quoted = await email({ text: forward('X <x@x.com>', 'Eu caí num golpe e preciso de ajuda, faz um Pix?') });
    expect([own.kind, quoted.kind]).toEqual(['emergency', 'analysis']);
  });

  it('does not reassure about a print that could not be read', async () => {
    const reply = await email({ subject: 'olha isso', image: { mimeType: 'image/png', base64: 'eA==' } });
    expect(reply.analysis).toMatchObject({ riskLevel: 'unknown', incomplete: true });
  });

  it('explains how to use the channel and escapes HTML', async () => {
    expect((await email({ text: 'Oi' })).kind).toBe('welcome');
    const reply = await email({ text: forward('Itaú <script>@gmail.com', 'x'), attachments: ['<img src=x>.exe'] });
    expect(reply.replyHtml).not.toContain('<img');
  });
});

it('separates fictional scam e-mails from honest ones without the AI', async () => {
  const wrong: string[] = [];
  for (const kind of ['golpes', 'legitimas'] as const) {
    for (const [from = '', subject = '', body = ''] of cases[kind]) {
      const { analysis } = await email({ subject, text: forward(from, body) });
      const alert = analysis?.riskLevel === 'high' || analysis?.riskLevel === 'medium';
      if (alert !== (kind === 'golpes')) wrong.push(`${kind}: ${subject}`);
    }
  }
  expect(wrong).toEqual([]);
});

it('protects the e-mail webhook', async () => {
  const body = { from: 'ana@gmail.com', text: 'Oi' };
  await request(createApp(loadConfig({ NODE_ENV: 'test' }))).post('/webhook/email').send(body).expect(503);

  const app = createApp(loadConfig({ NODE_ENV: 'test', EMAIL_WEBHOOK_SECRET: 'segredo-de-teste' }));
  await request(app).post('/webhook/email').send(body).expect(401);
  const send = (data: object) => request(app).post('/webhook/email').set('x-webhook-secret', 'segredo-de-teste').send(data);
  await send({ text: 'Oi' }).expect(400);
  const { body: reply } = await send(body).expect(200);
  expect(reply.replyText).toContain('Encaminhar');
});

describe('Google identity', () => {
  const send = (payload: object | Error, address = 'Bot@gmail.com') => {
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockImplementation(async () => {
      if (payload instanceof Error) throw payload;
      return { getPayload: () => payload };
    });
    return request(createApp(loadConfig({ NODE_ENV: 'test', EMAIL_BOT_ADDRESS: address })))
      .post('/webhook/email').set('authorization', 'Bearer x').send({ from: 'ana@gmail.com', text: 'Oi' });
  };
  afterEach(() => vi.restoreAllMocks());

  it('accepts only the verified bot account', async () => {
    await send({ email: 'bot@gmail.com', email_verified: true }).expect(200);
    await send({ email: 'bot@gmail.com', email_verified: false }).expect(401);
    await send({ email: 'outra@gmail.com', email_verified: true }).expect(401);
    await send(new Error('bad signature')).expect(401);
    await send({ email: '', email_verified: true }, '').expect(503);
  });

  it('rejects a forged token without mocks', async () => {
    const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const forged = `${part({ alg: 'none' })}.${part({ email: 'bot@gmail.com', email_verified: true })}.`;
    expect(await isGoogleAccount(forged, 'bot@gmail.com')).toBe(false);
  });
});

describe('Gmail script', () => {
  function run(overrides: Record<string, unknown> = {}, status = 200, allowed = '', secret = 's') {
    const headers = { 'Authentication-Results': 'mx.google.com; dmarc=pass', ...(overrides.headers as object) } as Record<string, string>;
    const message = {
      isUnread: () => true, markRead: vi.fn(), reply: vi.fn(),
      getFrom: () => overrides.from ?? 'Ana <ana@gmail.com>', getReplyTo: () => overrides.replyTo ?? '',
      getHeader: (name: string) => headers[name] ?? '', getSubject: () => 'Fwd: aviso',
      getPlainBody: () => 'texto', getBody: () => '<p>texto</p>', getAttachments: () => [],
    };
    const thread = { getMessages: () => [message], moveToTrash: vi.fn() };
    const props: Record<string, string> = { BOT_URL: 'https://bot.example/', EMAIL_WEBHOOK_SECRET: secret, REMETENTES_PERMITIDOS: allowed };
    const cache = new Map<string, string>();
    const fetch = vi.fn((_url: string, _options: { headers: object }) => ({
      getResponseCode: () => status, getContentText: () => JSON.stringify({ replyText: 'r', replyHtml: '<b>r</b>' }),
    }));
    const context = vm.createContext({
      console: { error: () => {} },
      LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
      PropertiesService: { getScriptProperties: () => ({ getProperty: (key: string) => props[key] }) },
      CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k), put: (k: string, v: string) => cache.set(k, v) }) },
      GmailApp: { search: () => [thread] }, MailApp: { getRemainingDailyQuota: () => 50 },
      Session: { getEffectiveUser: () => ({ getEmail: () => 'bot@gmail.com' }) }, UrlFetchApp: { fetch },
      ScriptApp: { getIdentityToken: () => 'jwt' },
    });
    vm.runInContext(readFileSync('integrations/email/Code.gs', 'utf8') + '\nresponderEmails();', context);
    return { message, thread, fetch };
  }

  it('answers, marks as read and discards the forwarded e-mail', () => {
    const { message, thread, fetch } = run();
    expect(fetch.mock.calls[0]?.[0]).toBe('https://bot.example/webhook/email');
    expect(message.reply).toHaveBeenCalledOnce();
    expect(message.markRead).toHaveBeenCalledOnce();
    expect(thread.moveToTrash).toHaveBeenCalledOnce();
  });

  it('identifies itself with Google when there is no secret', () => {
    const headers = (secret: string) => run({}, 200, '', secret).fetch.mock.calls[0]?.[1].headers;
    expect(headers('')).toEqual({ Authorization: 'Bearer jwt' });
    expect(headers('s')).toEqual({ 'x-webhook-secret': 's' });
  });

  it('tries again later when the server is unavailable', () => {
    const { message, thread } = run({}, 503);
    expect(message.reply).not.toHaveBeenCalled();
    expect(message.markRead).not.toHaveBeenCalled();
    expect(thread.moveToTrash).not.toHaveBeenCalled();
  });

  it.each([
    ['itself', { from: 'bot@gmail.com' }],
    ['robots', { from: 'no-reply@accounts.google.com' }],
    ['forged senders', { headers: { 'Authentication-Results': 'dmarc=fail' } }],
    ['automatic replies', { headers: { 'Auto-Submitted': 'auto-replied' } }],
    ['mailing lists', { headers: { 'List-Id': 'x' } }],
    ['another reply address', { replyTo: 'vitima@gmail.com' }],
  ])('never answers %s and keeps the message', (_name, overrides) => {
    const { message, thread, fetch } = run(overrides);
    expect(fetch).not.toHaveBeenCalled();
    expect(message.reply).not.toHaveBeenCalled();
    expect(thread.moveToTrash).not.toHaveBeenCalled();
  });

  it('respects the optional family list', () => {
    expect(run({}, 200, 'filho@gmail.com').message.reply).not.toHaveBeenCalled();
    expect(run({}, 200, 'filho@gmail.com, ana@gmail.com').message.reply).toHaveBeenCalledOnce();
  });
});
