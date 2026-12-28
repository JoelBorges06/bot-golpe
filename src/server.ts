import express, { type Request, type Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleIncomingMessage } from './bot/messageHandler.js';
import { config, type AppConfig } from './config.js';
import { analyzeMessage } from './core/analyzer.js';
import { detectEmergency, formatEmergencyMessage } from './core/emergency.js';
import { formatWelcomeMessage } from './core/formatter.js';
import { EvolutionWhatsAppAdapter } from './providers/evolution.js';
import { MetaWhatsAppAdapter, verifyMetaSignature } from './providers/meta.js';
import { buildTwimlReply, TwilioWhatsAppAdapter } from './providers/twilio.js';
import { MessageDeduplicator, SimpleRateLimiter } from './providers/types.js';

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
  app.use(express.static(publicDir));

  // Health check endpoint (never exposes secrets)
  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'bot-golpe',
      activeProvider: appConfig.WHATSAPP_PROVIDER,
      aiEnabled: Boolean(geminiConfig),
      aiModel: geminiConfig ? geminiConfig.model : null,
      webhooks: {
        meta: '/webhook/meta',
        evolution: '/webhook/evolution',
        twilio: '/webhook/twilio',
      },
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
      const clientKey = `api:${req.ip || 'local'}`;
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
          const emergency = detectEmergency(text);
          if (emergency) {
            res.json({
              kind: 'emergency',
              riskLevel: 'high',
              score: 100,
              engine: 'local',
              usedAI: false,
              emergency,
              formattedMessage: formatEmergencyMessage(emergency),
              familyShareMessage:
                'Oi! Acho que posso ter caído em um golpe e o assistente É Golpe? me deu um passo a passo de emergência. Pode me ajudar a conferir com o banco agora?',
            });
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

        res.json({ kind: 'analysis', ...result });
      } catch (error) {
        console.error('[api/analyze] erro:', error);
        res.status(500).json({ error: 'Não foi possível concluir a análise agora.' });
      }
    }
  );

  app.get('/api/welcome', (_req: Request, res: Response) => {
    res.json({ message: formatWelcomeMessage() });
  });

  // ------------------------------------------------------------------
  // Webhook 1: Meta WhatsApp Cloud API
  // ------------------------------------------------------------------
  app.get('/webhook/meta', (req: Request, res: Response) => {
    const challenge = metaAdapter.verifyChallenge(req.query as Record<string, unknown>);
    res.status(challenge.status).send(challenge.body);
  });

  app.post('/webhook/meta', (req: RawBodyRequest, res: Response) => {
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
      if (!rateLimiter.allow(`meta:${incoming.from}`)) continue;
      void handleIncomingMessage(incoming, { geminiConfig })
        .then((out) => metaAdapter.sendText(incoming.from, out.replyText))
        .catch((err) => {
          console.error('[webhook/meta] erro ao processar mensagem:', err instanceof Error ? err.message : String(err));
        });
    }
  });

  // ------------------------------------------------------------------
  // Webhook 2: Evolution API v2
  // ------------------------------------------------------------------
  app.post('/webhook/evolution', (req: Request, res: Response) => {
    const secret = req.header('x-webhook-secret') ?? req.header('apikey');
    if (!evolutionAdapter.verifyWebhookSecret(secret)) {
      res.status(401).json({ error: 'Segredo do webhook inválido.' });
      return;
    }

    const incomingList = evolutionAdapter.parseWebhook(req.body);
    res.status(200).json({ received: incomingList.length });

    for (const incoming of incomingList) {
      if (dedup.isDuplicate(`evolution:${incoming.messageId}`)) continue;
      if (!rateLimiter.allow(`evolution:${incoming.from}`)) continue;
      void handleIncomingMessage(incoming, { geminiConfig })
        .then((out) => evolutionAdapter.sendText(incoming.from, out.replyText))
        .catch((err) => {
          console.error('[webhook/evolution] erro ao processar mensagem:', err instanceof Error ? err.message : String(err));
        });
    }
  });

  // ------------------------------------------------------------------
  // Webhook 3: Twilio WhatsApp (responds inline with TwiML)
  // ------------------------------------------------------------------
  app.post('/webhook/twilio', async (req: Request, res: Response) => {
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
      const out = await handleIncomingMessage(incoming, { geminiConfig });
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

  // Multer / generic error handler
  app.use((err: Error, _req: Request, res: Response, _next: express.NextFunction) => {
    res.status(400).json({ error: err.message || 'Erro na requisição.' });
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
