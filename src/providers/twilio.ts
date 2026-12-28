import crypto from 'node:crypto';
import type { ImageInput, IncomingWhatsAppMessage } from '../core/types.js';
import type { WhatsAppProviderAdapter } from './types.js';

export interface TwilioProviderConfig {
  accountSid: string;
  authToken: string;
  whatsappFrom: string;
  validateSignature: boolean;
  webhookUrl: string;
  maxImageSizeBytes: number;
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildTwimlReply(message: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escapeXml(message.slice(0, 1600))}</Message></Response>`;
}

export function verifyTwilioSignature(
  url: string,
  params: Record<string, string>,
  signatureHeader: string | undefined,
  authToken: string
): boolean {
  if (!authToken || !signatureHeader || !url) return false;
  const sortedKeys = Object.keys(params).sort();
  let data = url;
  for (const key of sortedKeys) {
    data += key + (params[key] ?? '');
  }
  const expected = crypto.createHmac('sha1', authToken).update(data).digest('base64');
  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export class TwilioWhatsAppAdapter implements WhatsAppProviderAdapter {
  readonly name = 'twilio' as const;

  constructor(private readonly cfg: TwilioProviderConfig) {}

  isSignatureValid(params: Record<string, string>, signatureHeader: string | undefined): boolean {
    if (!this.cfg.validateSignature) return true;
    return verifyTwilioSignature(
      this.cfg.webhookUrl,
      params,
      signatureHeader,
      this.cfg.authToken
    );
  }

  parseWebhook(payload: unknown): IncomingWhatsAppMessage[] {
    const params = payload as Record<string, string | undefined>;
    if (!params?.From) return [];

    const messageId = params.MessageSid ?? params.SmsSid ?? `twilio-${Date.now()}`;
    const numMedia = Number(params.NumMedia ?? '0');
    const body = (params.Body ?? '').trim();

    if (numMedia > 0 && params.MediaUrl0) {
      const mediaType = (params.MediaContentType0 ?? '').split(';')[0] ?? '';
      if (mediaType.startsWith('image/')) {
        const mediaUrl = params.MediaUrl0;
        return [
          {
            provider: 'twilio',
            messageId,
            from: params.From,
            senderName: params.ProfileName,
            text: body || undefined,
            isForwarded: params.Forwarded === 'true',
            rawType: 'image',
            downloadImage: () => this.downloadMedia(mediaUrl, mediaType),
          },
        ];
      }
      if (mediaType.startsWith('audio/')) {
        const mediaUrl = params.MediaUrl0;
        return [
          {
            provider: 'twilio',
            messageId,
            from: params.From,
            senderName: params.ProfileName,
            text: body || undefined,
            isForwarded: params.Forwarded === 'true',
            rawType: 'audio',
            downloadAudio: () => this.downloadMedia(mediaUrl, mediaType),
          },
        ];
      }
      return [
        {
          provider: 'twilio',
          messageId,
          from: params.From,
          senderName: params.ProfileName,
          rawType: 'unsupported',
        },
      ];
    }

    if (body) {
      return [
        {
          provider: 'twilio',
          messageId,
          from: params.From,
          senderName: params.ProfileName,
          text: body,
          isForwarded: params.Forwarded === 'true',
          rawType: 'text',
        },
      ];
    }

    return [
      {
        provider: 'twilio',
        messageId,
        from: params.From,
        senderName: params.ProfileName,
        rawType: 'unsupported',
      },
    ];
  }

  private async downloadMedia(url: string, mimeType: string): Promise<ImageInput | undefined> {
    const headers: Record<string, string> = {};
    if (this.cfg.accountSid && this.cfg.authToken) {
      const basic = Buffer.from(`${this.cfg.accountSid}:${this.cfg.authToken}`).toString('base64');
      headers.Authorization = `Basic ${basic}`;
    }

    const res = await fetch(url, { headers });
    if (!res.ok) {
      throw new Error(`Twilio media download failed (${res.status})`);
    }
    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength > this.cfg.maxImageSizeBytes) {
      throw new Error('Imagem acima do tamanho máximo permitido.');
    }

    return {
      buffer: Buffer.from(arrayBuffer),
      mimeType,
    };
  }

  async sendText(to: string, text: string): Promise<void> {
    if (!this.cfg.accountSid || !this.cfg.authToken || !this.cfg.whatsappFrom) {
      throw new Error('Credenciais de envio ausentes (twilio).');
    }

    const form = new URLSearchParams({
      From: this.cfg.whatsappFrom,
      To: to,
      Body: text.slice(0, 1600),
    });

    const basic = Buffer.from(`${this.cfg.accountSid}:${this.cfg.authToken}`).toString('base64');
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(this.cfg.accountSid)}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basic}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      }
    );

    if (!res.ok) {
      const details = await res.text();
      throw new Error(`Twilio sendText failed (${res.status}): ${details}`);
    }
  }
}
