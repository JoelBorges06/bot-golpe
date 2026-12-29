import type { IncomingWhatsAppMessage, MediaInput } from '../core/types.js';
import type { WhatsAppProviderAdapter } from './types.js';

export interface EvolutionProviderConfig {
  apiUrl: string;
  apiKey: string;
  instance: string;
  webhookSecret?: string;
  maxImageSizeBytes: number;
}

interface EvolutionWebhookPayload {
  event?: string;
  instance?: string;
  data?: {
    key?: {
      id?: string;
      fromMe?: boolean;
      remoteJid?: string;
    };
    pushName?: string;
    message?: EvolutionMessage;
    base64?: string;
  };
}

interface EvolutionMessage {
  conversation?: string;
  extendedTextMessage?: { text?: string; contextInfo?: { isForwarded?: boolean } };
  imageMessage?: {
    caption?: string;
    mimetype?: string;
    base64?: string;
    contextInfo?: { isForwarded?: boolean };
  };
  audioMessage?: {
    mimetype?: string;
    base64?: string;
    contextInfo?: { isForwarded?: boolean };
  };
  base64?: string;
  reactionMessage?: unknown;
  protocolMessage?: unknown;
  /** Chats with disappearing messages wrap the real content */
  ephemeralMessage?: { message?: EvolutionMessage };
  viewOnceMessage?: { message?: EvolutionMessage };
  viewOnceMessageV2?: { message?: EvolutionMessage };
}

export class EvolutionWhatsAppAdapter implements WhatsAppProviderAdapter {
  readonly name = 'evolution' as const;

  constructor(private readonly cfg: EvolutionProviderConfig) {}

  verifyWebhookSecret(headerValue: string | undefined): boolean {
    if (!this.cfg.webhookSecret) return true;
    return headerValue === this.cfg.webhookSecret;
  }

  parseWebhook(payload: unknown): IncomingWhatsAppMessage[] {
    const body = payload as EvolutionWebhookPayload;
    if (!body?.data?.key) return [];

    // Ignore events other than incoming messages when event field is present
    if (body.event && body.event.toLowerCase() !== 'messages.upsert') {
      return [];
    }

    const { key, pushName } = body.data;
    const wrapped = body.data.message;
    const message =
      (wrapped?.ephemeralMessage ?? wrapped?.viewOnceMessage ?? wrapped?.viewOnceMessageV2)?.message ?? wrapped;
    if (!key.id || !key.remoteJid || key.fromMe) return [];
    // Ignore group messages by default so bot stays private & helpful
    if (/@(?:g\.us|broadcast|newsletter)$/.test(key.remoteJid)) return [];
    // Emoji reactions, edits and deletions are not messages waiting for an answer
    if (message?.reactionMessage || message?.protocolMessage) return [];

    const text =
      message?.conversation ??
      message?.extendedTextMessage?.text;

    if (text) {
      return [
        {
          provider: 'evolution',
          messageId: key.id,
          from: key.remoteJid,
          senderName: pushName,
          text,
          isForwarded: Boolean(message?.extendedTextMessage?.contextInfo?.isForwarded),
          rawType: 'text',
        },
      ];
    }

    if (message?.imageMessage) {
      const mimeType = (message.imageMessage.mimetype ?? 'image/jpeg').split(';')[0] ?? 'image/jpeg';
      const inlineBase64 = message.imageMessage.base64 ?? message.base64 ?? body.data.base64;
      const inlineImage = inlineBase64 ? this.decodeBase64Media(inlineBase64, mimeType) : undefined;

      return [
        {
          provider: 'evolution',
          messageId: key.id,
          from: key.remoteJid,
          senderName: pushName,
          text: message.imageMessage.caption,
          image: inlineImage,
          downloadImage: inlineImage ? undefined : () => this.fetchBase64Media(key.id as string, mimeType),
          isForwarded: Boolean(message.imageMessage.contextInfo?.isForwarded),
          rawType: 'image',
        },
      ];
    }

    if (message?.audioMessage) {
      const mimeType = (message.audioMessage.mimetype ?? 'audio/ogg').split(';')[0] ?? 'audio/ogg';
      const inlineBase64 = message.audioMessage.base64 ?? message.base64 ?? body.data.base64;
      const inlineAudio = inlineBase64 ? this.decodeBase64Media(inlineBase64, mimeType) : undefined;

      return [
        {
          provider: 'evolution',
          messageId: key.id,
          from: key.remoteJid,
          senderName: pushName,
          audio: inlineAudio,
          downloadAudio: inlineAudio ? undefined : () => this.fetchBase64Media(key.id as string, mimeType),
          isForwarded: Boolean(message.audioMessage.contextInfo?.isForwarded),
          rawType: 'audio',
        },
      ];
    }

    return [
      {
        provider: 'evolution',
        messageId: key.id,
        from: key.remoteJid,
        senderName: pushName,
        rawType: 'unsupported',
      },
    ];
  }

  private decodeBase64Media(raw: string, mimeType: string): MediaInput | undefined {
    const clean = raw.includes(',') ? raw.split(',')[1] ?? raw : raw;
    const buffer = Buffer.from(clean, 'base64');
    if (!buffer.length || buffer.length > this.cfg.maxImageSizeBytes) return undefined;
    return { buffer, mimeType };
  }

  private async fetchBase64Media(messageId: string, fallbackMime: string): Promise<MediaInput | undefined> {
    if (!this.cfg.apiKey) return undefined;
    const baseUrl = this.cfg.apiUrl.replace(/\/$/, '');
    const res = await fetch(
      `${baseUrl}/chat/getBase64FromMediaMessage/${encodeURIComponent(this.cfg.instance)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.cfg.apiKey,
        },
        body: JSON.stringify({ message: { key: { id: messageId } } }),
      }
    );
    if (!res.ok) {
      throw new Error(`Evolution media fetch failed (${res.status})`);
    }
    const json = (await res.json()) as { base64?: string; mimetype?: string };
    if (!json.base64) return undefined;
    return this.decodeBase64Media(json.base64, json.mimetype ?? fallbackMime);
  }

  async sendText(to: string, text: string): Promise<void> {
    if (!this.cfg.apiKey) {
      throw new Error('Credenciais de envio ausentes (evolution).');
    }

    const baseUrl = this.cfg.apiUrl.replace(/\/$/, '');
    const res = await fetch(
      `${baseUrl}/message/sendText/${encodeURIComponent(this.cfg.instance)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.cfg.apiKey,
        },
        body: JSON.stringify({
          number: to.replace('@s.whatsapp.net', ''),
          text: text.slice(0, 4096),
        }),
      }
    );

    if (!res.ok) {
      const details = await res.text();
      throw new Error(`Evolution sendText failed (${res.status}): ${details}`);
    }
  }
}
