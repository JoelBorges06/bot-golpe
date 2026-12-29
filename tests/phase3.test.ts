import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { handleIncomingMessage } from '../src/bot/messageHandler.js';
import { loadConfig } from '../src/config.js';
import { analyzeMessage } from '../src/core/analyzer.js';
import { detectEmergency, formatEmergencyMessage } from '../src/core/emergency.js';
import { analyzeBoleto, analyzePixCopiaECola } from '../src/core/paymentAnalyzer.js';
import { MetaWhatsAppAdapter } from '../src/providers/meta.js';
import { EvolutionWhatsAppAdapter } from '../src/providers/evolution.js';
import { SimpleRateLimiter } from '../src/providers/types.js';
import { createApp } from '../src/server.js';
import { buildValidPix } from './pixExample.js';

describe('emergency flow', () => {
  it('detects paid Pix scam and responds with MED guidance', () => {
    const det = detectEmergency('Socorro, já fiz o Pix da taxa agora mesmo!');
    expect(det?.type).toBe('paid');
    const msg = formatEmergencyMessage(det!);
    expect(msg).toContain('MED');
    expect(msg).toContain('Boletim de Ocorrência');
    expect(msg).toContain('190');
  });

  it('detects shared password/code and installed remote app', () => {
    expect(detectEmergency('Já passei o código SMS que chegou no celular')?.type).toBe('shared_secret');
    expect(detectEmergency('Eu instalei o AnyDesk que o suporte pediu')?.type).toBe('installed_app');
    expect(detectEmergency('Cliquei sem querer no link suspeito')?.type).toBe('clicked');
  });

  it('routes emergency cleanly through handleIncomingMessage and /api/analyze', async () => {
    const botOut = await handleIncomingMessage({
      provider: 'meta',
      messageId: 'em-1',
      from: '5511999999999',
      text: 'Já paguei o boleto e acho que caí no golpe',
      rawType: 'text',
    });
    expect(botOut.kind).toBe('emergency');
    expect(botOut.replyText).toContain('CALMA, VOU TE AJUDAR');

    const app = createApp(loadConfig({ NODE_ENV: 'test', GEMINI_API_KEY: '' }));
    const res = await request(app)
      .post('/api/analyze')
      .send({ text: 'Já fiz o Pix para desbloquear meu CPF' });
    expect(res.status).toBe(200);
    expect(res.body.kind).toBe('emergency');
    expect(res.body.familyShareMessage).toContain('emergência');
  });
});

describe('Pix Copia e Cola and boleto analyzer', () => {
  it('validates CRC16 and flags institution mismatch for fake Receita Federal Pix', async () => {
    const fakePix = buildValidPix('SOLUCOES DIGITAIS LTDA', 'SAO PAULO', '147.90');
    const pix = analyzePixCopiaECola(`Receita Federal: pague agora ${fakePix}`);
    expect(pix).not.toBeNull();
    expect(pix!.crcValid).toBe(true);
    expect(pix!.recipientName).toBe('SOLUCOES DIGITAIS LTDA');
    expect(pix!.amount).toBeCloseTo(147.9);
    expect(pix!.riskPoints).toBeGreaterThanOrEqual(45);

    const full = await analyzeMessage({
      text: `Receita Federal: regularize seu CPF pagando ${fakePix}`,
      skipAI: true,
    });
    expect(full.riskLevel).toBe('high');
    expect(full.payments.length).toBe(1);
    expect(full.formattedMessage).toContain('SOLUCOES DIGITAIS LTDA');
    expect(full.familyShareMessage).toContain('ALERTA DE POSSÍVEL GOLPE');
  });

  it('flags tampered CRC16 in Pix payload', () => {
    const valid = buildValidPix('LOJA EXEMPLO', 'CURITIBA', '50.00');
    const tampered = valid.slice(0, -4) + 'FFFF';
    const pix = analyzePixCopiaECola(tampered);
    expect(pix?.crcValid).toBe(false);
    expect(pix?.riskPoints).toBeGreaterThanOrEqual(35);
  });

  it('identifies boleto bank code and flags non-tax boleto claiming to be Receita Federal', () => {
    // 47-digit commercial boleto starting with 237 (Bradesco)
    const boletoLine = '23793.38128 60000.000003 00000.000400 1 84340000019900';
    const boleto = analyzeBoleto(`Receita Federal multa: pague o boleto ${boletoLine}`);
    expect(boleto).not.toBeNull();
    expect(boleto!.bankName).toBe('Bradesco');
    expect(boleto!.isValidLength).toBe(true);
    expect(boleto!.amount).toBeCloseTo(199);
    expect(boleto!.riskPoints).toBeGreaterThanOrEqual(25);
  });
});

describe('audio support and rate limiter', () => {
  it('parses audio messages in Meta and Evolution adapters', () => {
    const meta = new MetaWhatsAppAdapter({
      verifyToken: 'v',
      accessToken: '',
      phoneNumberId: '',
      graphApiVersion: 'v22.0',
      maxImageSizeBytes: 5 * 1024 * 1024,
    });
    const metaMsgs = meta.parseWebhook({
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    id: 'aud-1',
                    from: '5511999999999',
                    type: 'audio',
                    audio: { id: 'media-1', mime_type: 'audio/ogg; codecs=opus' },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    expect(metaMsgs[0]?.rawType).toBe('audio');
    expect(metaMsgs[0]?.downloadAudio).toBeTypeOf('function');

    const evo = new EvolutionWhatsAppAdapter({
      apiUrl: 'http://localhost:8080',
      apiKey: '',
      instance: 'bot',
      maxImageSizeBytes: 5 * 1024 * 1024,
    });
    const evoMsgs = evo.parseWebhook({
      event: 'messages.upsert',
      data: {
        key: { id: 'evo-aud', fromMe: false, remoteJid: '5511999999999@s.whatsapp.net' },
        message: {
          audioMessage: {
            mimetype: 'audio/ogg',
            base64: Buffer.from('fake-ogg').toString('base64'),
          },
        },
      },
    });
    expect(evoMsgs[0]?.rawType).toBe('audio');
    expect(evoMsgs[0]?.audio?.mimeType).toBe('audio/ogg');
  });

  it('gives honest fallback for audio when AI is disabled and analyzes transcript when AI is enabled', async () => {
    const offline = await analyzeMessage({
      audio: { buffer: Buffer.from('audio-bytes'), mimeType: 'audio/ogg' },
      skipAI: true,
    });
    expect(offline.riskLevel).toBe('unknown');
    expect(offline.formattedMessage).toContain('escuta automática de áudios está desativada');

    const mockAI = vi.fn().mockResolvedValue({
      riskLevel: 'high' as const,
      confidence: 0.92,
      summary: 'O áudio tenta enganar se passando por filho pedindo Pix urgente.',
      detectedInstitution: null,
      signals: [{ title: 'Pressão para Pix', explanation: 'Pede pagamento imediato.', severity: 'high' as const }],
      recommendedActions: ['Ligue para o número antigo do seu filho.'],
      audioTranscription: 'Oi mãe, troquei de número e preciso que você faça um Pix agora.',
    });

    const online = await analyzeMessage(
      { audio: { buffer: Buffer.from('audio-bytes'), mimeType: 'audio/ogg' } },
      {
        geminiConfig: { apiKey: 'test-key', model: 'gemini-3.5-flash-lite', timeoutMs: 5000 },
        aiRunner: mockAI,
      }
    );
    expect(online.riskLevel).toBe('high');
    expect(online.audioTranscription).toContain('troquei de número');
    expect(online.formattedMessage).toContain('Resumo do que ouvi no áudio');
  });

  it('enforces fixed-window rate limiting', () => {
    const limiter = new SimpleRateLimiter(2, 1000);
    expect(limiter.allow('user-1', 100)).toBe(true);
    expect(limiter.allow('user-1', 200)).toBe(true);
    expect(limiter.allow('user-1', 300)).toBe(false);
    expect(limiter.allow('user-2', 300)).toBe(true);
    expect(limiter.allow('user-1', 1200)).toBe(true);
  });
});
