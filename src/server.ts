import express, { type Request, type Response } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleIncomingMessage } from './bot/messageHandler.js';
import { AlertSubscriptionStore } from './bot/subscriptionStore.js';
import { config, type AppConfig } from './config.js';
import { formatAlertMessage, getTipOfDay, WEEKLY_SCAM_ALERTS } from './core/alerts.js';
import { analyzeMessage } from './core/analyzer.js';
import { analyzeEmail, emailSchema } from './core/email.js';
import { isGoogleAccount } from './core/googleIdentity.js';
import { detectEmergency, formatEmergencyMessage, type EmergencyDetection } from './core/emergency.js';
import { formatTechnicalFailureMessage, formatTooManyMessages, formatWelcomeMessage } from './core/formatter.js';
import type { IncomingWhatsAppMessage } from './core/types.js';
import { EvolutionWhatsAppAdapter } from './providers/evolution.js';
import { MetaWhatsAppAdapter, verifyMetaSignature } from './providers/meta.js';
import { buildTwimlReply, TwilioWhatsAppAdapter } from './providers/twilio.js';
import {
  MessageDeduplicator,
  sendWithRetry,
  SimpleRateLimiter,
  type WhatsAppProviderAdapter,
} from './providers/types.js';

interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

export function createApp(appConfig: AppConfig = config) {
  const app = express();
  const maxImageSizeBytes = Math.round(appConfig.MAX_IMAGE_SIZE_MB * 1024 * 1024);

  const geminiConfig = appConfig.GEMINI_API_KEY
    ? {
        apiKey: appConfig.GEMINI_API_KEY,
        model: appConfig.GEMINI_MODEL,
        timeoutMs: appConfig.GEMINI_TIMEOUT_MS,
      }
    : undefined;

  // Shows whether the AI really answers, not just whether a key was typed in.
  let aiStatus: 'disabled' | 'untested' | 'ok' | 'failing' = geminiConfig ? 'untested' : 'disabled';
  function trackAI(analysis?: { engine: string }) {
    if (analysis?.engine === 'hybrid') aiStatus = 'ok';
    else if (analysis?.engine === 'ai_fallback') aiStatus = 'failing';
  }

  const metaAdapter = new MetaWhatsAppAdapter({
    verifyToken: appConfig.META_VERIFY_TOKEN,
    accessToken: appConfig.META_ACCESS_TOKEN,
    phoneNumberId: appConfig.META_PHONE_NUMBER_ID,
    appSecret: appConfig.META_APP_SECRET || undefined,
    graphApiVersion: appConfig.META_GRAPH_API_VERSION,
    maxImageSizeBytes,
  });

  const evolutionAdapter = new EvolutionWhatsAppAdapter({
    apiUrl: appConfig.EVOLUTION_API_URL,
    apiKey: appConfig.EVOLUTION_API_KEY,
    instance: appConfig.EVOLUTION_INSTANCE,
    webhookSecret: appConfig.EVOLUTION_WEBHOOK_SECRET || undefined,
    maxImageSizeBytes,
  });

  const twilioAdapter = new TwilioWhatsAppAdapter({
    accountSid: appConfig.TWILIO_ACCOUNT_SID,
    authToken: appConfig.TWILIO_AUTH_TOKEN,
    whatsappFrom: appConfig.TWILIO_WHATSAPP_FROM,
    validateSignature: appConfig.TWILIO_VALIDATE_SIGNATURE,
    webhookUrl: appConfig.TWILIO_WEBHOOK_URL,
    maxImageSizeBytes,
  });

  const dedup = new MessageDeduplicator();
  const rateLimiter = new SimpleRateLimiter(15, 60 * 1000);
  const noticeLimiter = new SimpleRateLimiter(1, 60 * 1000);
  const subscriptionStore = new AlertSubscriptionStore(appConfig.ALERT_SUBSCRIBERS_FILE);

  // Behind Render every visitor shares the proxy address, so one person could use up
  // everyone's limit. Cloudflare, in front of Render, sets this header; it only affects limits.
  function clientAddress(req: Request): string {
    const forwarded = process.env.RENDER ? req.header('cf-connecting-ip') : undefined;
    return forwarded || req.ip || 'local';
  }

  function emergencyResponse(emergency: EmergencyDetection, usedAI = false) {
    return {
      kind: 'emergency',
      riskLevel: 'high',
      score: 100,
      engine: usedAI ? 'hybrid' : 'local',
      usedAI,
      emergency,
      formattedMessage: formatEmergencyMessage(emergency),
      familyShareMessage:
        'Oi! Acho que posso ter caído em um golpe e o assistente É Golpe? me deu um passo a passo de emergência. Pode me ajudar a conferir com o banco agora?',
    };
  }

  /** Every message gets some answer: silence could be read as "it is safe". */
  async function answer(adapter: WhatsAppProviderAdapter, incoming: IncomingWhatsAppMessage): Promise<void> {
    const sender = `${adapter.name}:${incoming.from}`;
    try {
      if (!rateLimiter.allow(sender)) {
        if (noticeLimiter.allow(sender)) await sendWithRetry(adapter, incoming.from, formatTooManyMessages());
        return;
      }
      let replyText: string;
      try {
        const out = await handleIncomingMessage(incoming, { geminiConfig, subscriptionStore });
        trackAI(out.analysis);
        replyText = out.replyText;
      } catch (err) {
        console.error(`[webhook/${adapter.name}] erro ao processar mensagem:`, err instanceof Error ? err.message : String(err));
        replyText = formatTechnicalFailureMessage();
      }
      await sendWithRetry(adapter, incoming.from, replyText);
    } catch (err) {
      console.error(`[webhook/${adapter.name}] erro ao responder:`, err instanceof Error ? err.message : String(err));
    }
  }

  function matchesSecret(provided: string, secret: string): boolean {
    const a = Buffer.from(provided.trim());
    const b = Buffer.from(secret.trim());
    return b.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  function isAdminAuthorized(authHeader: string | undefined): boolean {
    if (!authHeader?.startsWith('Bearer ')) return false;
    return matchesSecret(authHeader.slice('Bearer '.length), appConfig.ADMIN_API_TOKEN);
  }

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxImageSizeBytes },
    fileFilter: (_req, file, cb) => {
      if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('audio/')) {
        cb(null, true);
      } else {
        cb(new Error('Envie apenas imagens (PNG, JPG, WEBP) ou áudios (OGG, MP3, WAV, M4A).'));
      }
    },
  });

  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next: express.NextFunction) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      // Scripts only from this site: a pasted scam message can never run code in the page
      'Content-Security-Policy':
        "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    });
    next();
  });

  app.use(
    express.json({
      limit: '15mb',
      verify: (req: RawBodyRequest, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: false }));

  // Serve the accessible browser simulator for quick testing before WhatsApp setup
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const publicDir = path.resolve(__dirname, '../public');
  app.get('/admin', (_req, res) => res.redirect('/admin.html'));
  app.use(express.static(publicDir));

  // Health check endpoint (never exposes secrets)
  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'bot-golpe',
      activeProvider: appConfig.WHATSAPP_PROVIDER,
      aiEnabled: Boolean(geminiConfig),
      aiStatus,
      aiModel: geminiConfig ? geminiConfig.model : null,
      alertStoreAvailable: subscriptionStore.isAvailable(),
      alertSubscribers: subscriptionStore.count(),
      alertPersistence: subscriptionStore.isPersistent() ? 'file' : 'memory',
      webhooks: {
        meta: '/webhook/meta',
        evolution: '/webhook/evolution',
        twilio: '/webhook/twilio',
        email: '/webhook/email',
      },
      emailEnabled: Boolean(appConfig.EMAIL_WEBHOOK_SECRET.trim() || appConfig.EMAIL_BOT_ADDRESS.trim()),
    });
  });

  // Direct API endpoint for simulator & automated testing (supports JSON or multipart image/audio)
  app.post(
    '/api/analyze',
    upload.fields([
      { name: 'image', maxCount: 1 },
      { name: 'audio', maxCount: 1 },
    ]),
    async (req: Request, res: Response) => {
      const clientKey = `api:${clientAddress(req)}`;
      if (!rateLimiter.allow(clientKey)) {
        res.status(429).json({
          error: 'Muitas verificações em sequência. Aguarde um minutinho e tente novamente.',
        });
        return;
      }

      try {
        const text = typeof req.body?.text === 'string' ? req.body.text : undefined;
        const skipAI = req.body?.skipAI === 'true' || req.body?.skipAI === true;
        const files = req.files as Record<string, Express.Multer.File[]> | undefined;
        const imageFile = files?.image?.[0];
        const audioFile = files?.audio?.[0];

        if (text && !imageFile && !audioFile) {
          const normalizedCmd = text
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[!?.,;:]+$/g, '');
          if (normalizedCmd === 'dica' || normalizedCmd === 'dica do dia' || normalizedCmd === 'dica de hoje') {
            const tip = getTipOfDay();
            res.json({
              kind: 'tip',
              riskLevel: 'low',
              score: 0,
              engine: 'local',
              usedAI: false,
              tip,
              formattedMessage: formatAlertMessage(tip),
            });
            return;
          }

          const emergency = detectEmergency(text);
          if (emergency) {
            res.json(emergencyResponse(emergency));
            return;
          }
        }

        const result = await analyzeMessage(
          {
            text,
            image: imageFile
              ? { buffer: imageFile.buffer, mimeType: imageFile.mimetype, filename: imageFile.originalname }
              : undefined,
            audio: audioFile
              ? { buffer: audioFile.buffer, mimeType: audioFile.mimetype, filename: audioFile.originalname }
              : undefined,
            skipAI,
          },
          { geminiConfig }
        );

        trackAI(result);
        const spokenEmergency = result.audioTranscription ? detectEmergency(result.audioTranscription) : null;
        res.json(spokenEmergency ? emergencyResponse(spokenEmergency, true) : { kind: 'analysis', ...result });
      } catch (error) {
        console.error('[api/analyze] erro:', error);
        res.status(500).json({ error: 'Não foi possível concluir a análise agora.' });
      }
    }
  );

  app.get('/api/welcome', (_req: Request, res: Response) => {
    res.json({ message: formatWelcomeMessage() });
  });

  app.get('/api/alerts/tip', (_req: Request, res: Response) => {
    const tip = getTipOfDay();
    res.json({
      tip,
      message: formatAlertMessage(tip),
      totalCatalog: WEEKLY_SCAM_ALERTS.length,
    });
  });

  app.get('/api/alerts/catalog', (_req: Request, res: Response) => {
    res.json({
      alerts: WEEKLY_SCAM_ALERTS.map((alert) => ({
        ...alert,
        formattedMessage: formatAlertMessage(alert),
      })),
    });
  });

  /**
   * Protected broadcast endpoint: sends an educational scam alert ONLY to
   * contacts who explicitly opted in via "ALERTAS" on WhatsApp.
   */
  app.post('/api/alerts/broadcast', async (req: Request, res: Response) => {
    if (!appConfig.ADMIN_API_TOKEN.trim()) {
      res.status(503).json({ error: 'ADMIN_API_TOKEN não configurado no servidor.' });
      return;
    }
    if (!isAdminAuthorized(req.header('authorization'))) {
      res.status(401).json({ error: 'Não autorizado.' });
      return;
    }

    const alertId = typeof req.body?.alertId === 'string' ? req.body.alertId : undefined;
    const customTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const customWarning = typeof req.body?.warning === 'string' ? req.body.warning.trim() : '';
    const customProtection = typeof req.body?.howToProtect === 'string' ? req.body.howToProtect.trim() : '';

    const hasCustomFields = ['title', 'warning', 'howToProtect'].some(
      (field) => Object.hasOwn(req.body ?? {}, field)
    );
    if (hasCustomFields && (!customTitle || !customWarning || !customProtection)) {
      res.status(400).json({ error: 'Preencha todos os campos do alerta personalizado.' });
      return;
    }
    if (Object.hasOwn(req.body ?? {}, 'alertId') && (!alertId || hasCustomFields)) {
      res.status(400).json({ error: 'Escolha apenas um alerta válido do catálogo ou um personalizado.' });
      return;
    }

    const alert =
      customTitle && customWarning && customProtection
        ? {
            id: 'custom',
            title: customTitle.slice(0, 120),
            shortWarning: customWarning.slice(0, 350),
            howToProtect: customProtection.slice(0, 350),
          }
        : alertId
          ? WEEKLY_SCAM_ALERTS.find((a) => a.id === alertId)
          : getTipOfDay();

    if (!alert) {
      res.status(400).json({ error: 'Alerta não encontrado.' });
      return;
    }

    if (!subscriptionStore.isAvailable()) {
      res.status(503).json({ error: 'Cadastro de inscritos indisponível.' });
      return;
    }
    const message = formatAlertMessage(alert);
    const subscribers = subscriptionStore.list();
    let skipped = 0;
    let sent = 0;
    let failed = 0;

    const adapterMap = {
      meta: metaAdapter,
      evolution: evolutionAdapter,
      twilio: twilioAdapter,
    };

    for (const sub of subscribers) {
      if (!subscriptionStore.isSubscribed(sub.provider, sub.recipient)) {
        skipped += 1;
        continue;
      }
      try {
        await adapterMap[sub.provider].sendText(sub.recipient, message);
        sent += 1;
      } catch {
        failed += 1;
        console.error('[alerts/broadcast] Falha ao enviar via', sub.provider);
      }
    }

    res.json({
      alertId: alert.id,
      totalSubscribers: subscribers.length,
      skipped,
      sent,
      failed,
    });
  });

  // ------------------------------------------------------------------
  // Webhook 1: Meta WhatsApp Cloud API
  // ------------------------------------------------------------------
  app.get('/webhook/meta', (req: Request, res: Response) => {
    const challenge = metaAdapter.verifyChallenge(req.query as Record<string, unknown>);
    res.status(challenge.status).send(challenge.body);
  });

  app.post('/webhook/meta', (req: RawBodyRequest, res: Response) => {
    if (appConfig.NODE_ENV === 'production' && !appConfig.META_APP_SECRET.trim()) {
      console.error('[webhook/meta] META_APP_SECRET ausente: mensagens recusadas.');
      res.status(503).json({ error: 'META_APP_SECRET não configurado no servidor.' });
      return;
    }
    const signature = req.header('x-hub-signature-256');
    if (!verifyMetaSignature(req.rawBody, signature, appConfig.META_APP_SECRET || undefined)) {
      res.status(401).json({ error: 'Assinatura inválida.' });
      return;
    }

    const incomingList = metaAdapter.parseWebhook(req.body);
    // Respond 200 quickly as required by Meta Cloud API
    res.status(200).json({ received: incomingList.length });

    for (const incoming of incomingList) {
      if (dedup.isDuplicate(`meta:${incoming.messageId}`)) continue;
      void answer(metaAdapter, incoming);
    }
  });

  // ------------------------------------------------------------------
  // Webhook 2: Evolution API v2
  // ------------------------------------------------------------------
  app.post('/webhook/evolution', (req: Request, res: Response) => {
    if (appConfig.NODE_ENV === 'production' && !appConfig.EVOLUTION_WEBHOOK_SECRET.trim()) {
      res.status(503).json({ error: 'EVOLUTION_WEBHOOK_SECRET não configurado no servidor.' });
      return;
    }
    const secret = req.header('x-webhook-secret') ?? req.header('apikey');
    if (!evolutionAdapter.verifyWebhookSecret(secret)) {
      res.status(401).json({ error: 'Segredo do webhook inválido.' });
      return;
    }

    const incomingList = evolutionAdapter.parseWebhook(req.body);
    res.status(200).json({ received: incomingList.length });

    for (const incoming of incomingList) {
      if (dedup.isDuplicate(`evolution:${incoming.messageId}`)) continue;
      void answer(evolutionAdapter, incoming);
    }
  });

  // ------------------------------------------------------------------
  // Webhook 3: Twilio WhatsApp (responds inline with TwiML)
  // ------------------------------------------------------------------
  app.post('/webhook/twilio', async (req: Request, res: Response) => {
    if (appConfig.NODE_ENV === 'production' && !(appConfig.TWILIO_VALIDATE_SIGNATURE && appConfig.TWILIO_AUTH_TOKEN.trim())) {
      res.status(503).send('Twilio signature validation is not configured');
      return;
    }
    const params = (req.body ?? {}) as Record<string, string>;
    const signature = req.header('x-twilio-signature');

    if (!twilioAdapter.isSignatureValid(params, signature)) {
      res.status(403).send('Invalid Twilio signature');
      return;
    }

    const incomingList = twilioAdapter.parseWebhook(params);
    const incoming = incomingList[0];

    if (!incoming || dedup.isDuplicate(`twilio:${incoming.messageId}`)) {
      res.type('text/xml').send('<?xml version="1.0" encoding="UTF-8"?><Response/>');
      return;
    }

    if (!rateLimiter.allow(`twilio:${incoming.from}`)) {
      res
        .type('text/xml')
        .send(buildTwimlReply('Recebi muitas mensagens seguidas. Aguarde um minutinho e tente novamente.'));
      return;
    }

    try {
      const out = await handleIncomingMessage(incoming, { geminiConfig, subscriptionStore });
      trackAI(out.analysis);
      res.type('text/xml').send(buildTwimlReply(out.replyText));
    } catch (err) {
      console.error('[webhook/twilio] erro ao processar mensagem:', err instanceof Error ? err.message : String(err));
      res
        .type('text/xml')
        .send(
          buildTwimlReply(
            'Desculpe, tive um probleminha técnico agora. Por segurança, não clique em links e tente enviar novamente em instantes.'
          )
        );
    }
  });

  // ------------------------------------------------------------------
  // Webhook 4: e-mails forwarded to the bot (integrations/email)
  // ------------------------------------------------------------------
  app.post('/webhook/email', async (req: Request, res: Response) => {
    if (!appConfig.EMAIL_WEBHOOK_SECRET.trim() && !appConfig.EMAIL_BOT_ADDRESS.trim()) {
      res.status(503).json({ error: 'E-mail do bot não configurado no servidor.' });
      return;
    }
    const identity = /^Bearer (.+)$/.exec(req.header('authorization') ?? '')?.[1] ?? '';
    if (
      !matchesSecret(req.header('x-webhook-secret') ?? '', appConfig.EMAIL_WEBHOOK_SECRET) &&
      !(await isGoogleAccount(identity, appConfig.EMAIL_BOT_ADDRESS))
    ) {
      res.status(401).json({ error: 'Identificação do webhook inválida.' });
      return;
    }
    const email = emailSchema.safeParse(req.body);
    if (!email.success) {
      res.status(400).json({ error: 'E-mail em formato inválido.' });
      return;
    }
    if (!rateLimiter.allow(`email:${email.data.from.toLowerCase()}`)) {
      res.status(429).json({ error: 'Muitos e-mails em sequência.' });
      return;
    }
    try {
      const { analysis, ...reply } = await analyzeEmail(email.data, { geminiConfig });
      trackAI(analysis);
      res.json({ ...reply, riskLevel: analysis?.riskLevel });
    } catch (err) {
      console.error('[webhook/email] erro ao analisar:', err instanceof Error ? err.message : String(err));
      res.status(500).json({ error: 'Não foi possível concluir a análise agora.' });
    }
  });

  // Android "Compartilhar" is handled by the service worker. This only runs if it is not active yet.
  app.post('/compartilhar', (_req: Request, res: Response) => {
    res.redirect(303, '/?compartilhar=falhou');
  });

  app.use((req: Request, res: Response) => {
    if (req.method === 'GET' && req.accepts(['html', 'json']) === 'html') {
      res.status(404).sendFile(path.join(publicDir, '404.html'));
      return;
    }
    res.status(404).json({ error: 'Endereço não encontrado.' });
  });

  // Multer / generic error handler
  app.use((err: Error, _req: Request, res: Response, _next: express.NextFunction) => {
    const tooLarge = 'code' in err && err.code === 'LIMIT_FILE_SIZE';
    res.status(400).json({
      error: tooLarge
        ? 'A foto ou o áudio é grande demais. Envie um print ou escreva o que a mensagem pede.'
        : err instanceof multer.MulterError || err instanceof SyntaxError
          ? 'Não consegui ler o que foi enviado. Tente de novo.'
          : err.message || 'Erro na requisição.',
    });
  });

  return app;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const app = createApp(config);
  app.listen(config.PORT, () => {
    console.log(`🚨 É Golpe? rodando em http://localhost:${config.PORT}`);
    console.log(`   Provedor padrão: ${config.WHATSAPP_PROVIDER}`);
    console.log(`   Motor de análise: ${config.GEMINI_API_KEY ? `Híbrido (Regras + Gemini ${config.GEMINI_MODEL})` : 'Local (Regras + Links)'}`);
    console.log(`   Webhooks: /webhook/meta | /webhook/evolution | /webhook/twilio`);
  });
}
