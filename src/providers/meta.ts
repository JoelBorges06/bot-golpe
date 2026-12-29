import crypto from 'node:crypto';
import type { ImageInput, IncomingWhatsAppMessage } from '../core/types.js';
import type { WhatsAppProviderAdapter } from './types.js';

export interface MetaProviderConfig {
  verifyToken: string;
  accessToken: string;
  phoneNumberId: string;
  appSecret?: string;
  graphApiVersion: string;
  maxImageSizeBytes: number;
}

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    changes?: Array<{
      field?: string;
      value?: {
        contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
        messages?: Array<{
          id?: string;
          from?: string;
          type?: string;
          text?: { body?: string };
          image?: { id?: string; mime_type?: string; caption?: string };
          document?: { id?: string; mime_type?: string; caption?: string };
          audio?: { id?: string; mime_type?: string };
          button?: { text?: string };
          interactive?: {
            button_reply?: { title?: string };
            list_reply?: { title?: string };
          };
          context?: { forwarded?: boolean; frequently_forwarded?: boolean };
        }>;
      };
    }>;
  }>;
}

export function verifyMetaSignature(
  rawBody: Buffer | undefined,
  signatureHeader: string | undefined,
  appSecret: string | undefined
): boolean {
  if (!appSecret) return true;
  if (!rawBody || !signatureHeader) return false;
  const expected =
    'sha256=' +
    crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');

  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export class MetaWhatsAppAdapter implements WhatsAppProviderAdapter {
  readonly name = 'meta' as const;

  constructor(private readonly cfg: MetaProviderConfig) {}

  verifyChallenge(query: Record<string, unknown>): { status: number; body: string } {
    const mode = query['hub.mode'];
    const token = query['hub.verify_token'];
    const challenge = query['hub.challenge'];

    if (mode === 'subscribe' && token === this.cfg.verifyToken && typeof challenge === 'string') {
      return { status: 200, body: challenge };
    }
    return { status: 403, body: 'Forbidden' };
  }

  parseWebhook(payload: unknown): IncomingWhatsAppMessage[] {
    const data = payload as MetaWebhookPayload;
    if (!data || !Array.isArray(data.entry)) return [];

    const messages: IncomingWhatsAppMessage[] = [];

    for (const entry of data.entry) {
      for (const change of entry.changes ?? []) {
        const value = change.value;
        if (!value?.messages?.length) continue;

        const nameByWaId = new Map<string, string>();
        for (const c of value.contacts ?? []) {
          if (c.wa_id && c.profile?.name) nameByWaId.set(c.wa_id, c.profile.name);
        }

        for (const msg of value.messages) {
          if (!msg.from || !msg.id) continue;
          const senderName = nameByWaId.get(msg.from);
          // An emoji reaction or a number change is not a message waiting for an answer
          if (msg.type === 'reaction' || msg.type === 'system') continue;
          const image = msg.image ?? (msg.document?.mime_type?.startsWith('image/') ? msg.document : undefined);
          const isForwarded = Boolean(msg.context?.forwarded || msg.context?.frequently_forwarded);

          if (msg.type === 'text' && msg.text?.body) {
            messages.push({
              provider: 'meta',
              messageId: msg.id,
              from: msg.from,
              senderName,
              text: msg.text.body,
              isForwarded,
              rawType: 'text',
            });
          } else if (image?.id) {
            const mediaId = image.id;
            const mimeType = image.mime_type ?? 'image/jpeg';
            messages.push({
              provider: 'meta',
              messageId: msg.id,
              from: msg.from,
              senderName,
              text: image.caption,
              isForwarded,
              rawType: 'image',
              downloadImage: () => this.downloadMedia(mediaId, mimeType),
            });
          } else if (msg.type === 'audio' && msg.audio?.id) {
            const mediaId = msg.audio.id;
            const mimeType = (msg.audio.mime_type ?? 'audio/ogg').split(';')[0] ?? 'audio/ogg';
            messages.push({
              provider: 'meta',
              messageId: msg.id,
              from: msg.from,
              senderName,
              isForwarded,
              rawType: 'audio',
              downloadAudio: () => this.downloadMedia(mediaId, mimeType),
            });
          } else if (msg.type === 'button' && msg.button?.text) {
            messages.push({
              provider: 'meta',
              messageId: msg.id,
              from: msg.from,
              senderName,
              text: msg.button.text,
              rawType: 'text',
            });
          } else if (msg.type === 'interactive') {
            const interactiveText =
              msg.interactive?.button_reply?.title ?? msg.interactive?.list_reply?.title;
            if (interactiveText) {
              messages.push({
                provider: 'meta',
                messageId: msg.id,
                from: msg.from,
                senderName,
                text: interactiveText,
                rawType: 'text',
              });
            }
          } else {
            messages.push({
              provider: 'meta',
              messageId: msg.id,
              from: msg.from,
              senderName,
              rawType: 'unsupported',
            });
          }
        }
      }
    }

    return messages;
  }

  async downloadMedia(mediaId: string, fallbackMime = 'image/jpeg'): Promise<ImageInput | undefined> {
    if (!this.cfg.accessToken) return undefined;

    const metaRes = await fetch(
      `https://graph.facebook.com/${this.cfg.graphApiVersion}/${encodeURIComponent(mediaId)}`,
      {
        headers: { Authorization: `Bearer ${this.cfg.accessToken}` },
      }
    );
    if (!metaRes.ok) {
      throw new Error(`Meta media lookup failed (${metaRes.status})`);
    }
    const metaJson = (await metaRes.json()) as { url?: string; mime_type?: string; file_size?: number };
    if (!metaJson.url) return undefined;
    if (metaJson.file_size && metaJson.file_size > this.cfg.maxImageSizeBytes) {
      throw new Error('Imagem acima do tamanho máximo permitido.');
    }

    const imgRes = await fetch(metaJson.url, {
      headers: { Authorization: `Bearer ${this.cfg.accessToken}` },
    });
    if (!imgRes.ok) {
      throw new Error(`Meta media download failed (${imgRes.status})`);
    }
    const arrayBuffer = await imgRes.arrayBuffer();
    if (arrayBuffer.byteLength > this.cfg.maxImageSizeBytes) {
      throw new Error('Imagem acima do tamanho máximo permitido.');
    }

    return {
      buffer: Buffer.from(arrayBuffer),
      mimeType: metaJson.mime_type ?? fallbackMime,
    };
  }

  async sendText(to: string, text: string): Promise<void> {
    if (!this.cfg.accessToken || !this.cfg.phoneNumberId) {
      throw new Error('Credenciais de envio ausentes (meta).');
    }

    const url = `https://graph.facebook.com/${this.cfg.graphApiVersion}/${encodeURIComponent(this.cfg.phoneNumberId)}/messages`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.cfg.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: {
          preview_url: false,
          body: text.slice(0, 4096),
        },
      }),
    });

    if (!res.ok) {
      const details = await res.text();
      throw new Error(`Meta sendText failed (${res.status}): ${details}`);
    }
  }
}
