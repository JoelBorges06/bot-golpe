import { z } from 'zod';
import { analyzeMessage, type AnalyzeOptions } from './analyzer.js';
import { detectEmergency, formatEmergencyMessage } from './emergency.js';
import { isGreetingOrHelp } from './heuristics.js';
import { OFFICIAL_CHANNELS, findOfficialDomainOwner } from './officialChannels.js';
import type { AnalysisResult, RiskSignal } from './types.js';
import { analyzeUrl } from './urlAnalyzer.js';

const MAX_TEXT = 12_000;

export const emailSchema = z.object({
  from: z.string().trim().min(3).max(320),
  subject: z.string().max(1000).default(''),
  text: z.string().max(400_000).default(''),
  html: z.string().max(1_500_000).default(''),
  attachments: z.array(z.string().max(300)).max(50).default([]),
  image: z
    .object({ mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']), base64: z.string().max(9_000_000) })
    .optional(),
});
export type EmailInput = z.infer<typeof emailSchema>;

export interface EmailReply {
  kind: 'welcome' | 'emergency' | 'analysis';
  replyText: string;
  replyHtml: string;
  analysis?: AnalysisResult;
}

const FORWARD_MARK =
  /^[>\s]*(?:-{2,}\s*(?:forwarded message|mensagem encaminhada|mensagem original|original message)\s*-{2,}|(?:in[ií]cio da mensagem (?:encaminhada|reenviada)|begin forwarded message):?)[ \t]*$/im;
/** Outlook and some phones forward with no dashed line, only "De:" followed by a date. */
const FORWARD_HEADER =
  /^[>\s*]*(?:de|from):\*?[ \t]*[^\n]*\n(?:[^\n]*\n){0,2}?[>\s*]*(?:enviad[ao](?: em)?|data|date|sent):/im;

export function splitForwardedEmail(raw: string) {
  const text = raw.replace(/\r\n?/g, '\n');
  const start = text.match(FORWARD_MARK)?.index ?? text.match(FORWARD_HEADER)?.index;
  if (start === undefined) return { note: text.trim(), forwarded: '', senderName: '', senderAddress: '' };

  const forwarded = text.slice(start);
  const line = forwarded.match(/^[>\s*]*(?:de|from):\*?[ \t]*([^\n]+)/im)?.[1] ?? '';
  const senderAddress = line.match(/[^\s<>"'(\[:]+@[^\s<>"')\]]+/)?.[0]?.toLowerCase() ?? '';
  const senderName = (line.split(/[<\[(]/)[0] ?? '').replace(/["*]/g, '').trim();
  // The recipient's own address has no use in the analysis, so it never reaches the AI.
  const body = forwarded.replace(/^[>\s*]*(?:para|to|cc|cco|bcc):\*?[^\n]*$/gim, '');
  return { note: text.slice(0, start).trim(), forwarded: body.trim(), senderName, senderAddress };
}

const BRANDS: Array<[RegExp, string]> = [
  [/\b(?:receita federal|gov\.br)\b/, 'receita-federal'],
  [/\binss\b/, 'inss'],
  [/\bcaixa (?:economica|tem)\b/, 'caixa'],
  [/\bbanco do brasil\b/, 'banco-do-brasil'],
  [/\bitau\b/, 'itau'],
  [/\bbradesco\b/, 'bradesco'],
  [/\bsantander\b/, 'santander'],
  [/\bnubank\b/, 'nubank'],
  [/\bcorreios\b/, 'correios'],
  [/\bbanco central\b/, 'banco-central'],
  [/\bserasa\b/, 'serasa'],
  [/\bdetran\b/, 'detran'],
];
// Stores also write from partner domains, so only a personal or bait address counts.
const STORES = /^(?:equipe |loja |suporte )?(?:mercado livre|mercado pago|amazon|netflix|shopee|magalu|magazine luiza|americanas|casas bahia|picpay|pagbank|whatsapp|shein)\b/;
const FREE_MAIL = /^(?:gmail|googlemail|hotmail|outlook|live|yahoo|uol|bol|terra|ig|icloud|proton|protonmail)\.(?:com|com\.br|me)$/;

const plain = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function senderSignal(name: string, address: string): RiskSignal | undefined {
  const domain = address.split('@')[1];
  if (domain && STORES.test(plain(name)) && isBaitSender(domain)) return mismatch(name, domain, true);
  const id = BRANDS.find(([pattern]) => pattern.test(plain(name)))?.[1];
  const brand = OFFICIAL_CHANNELS.find((channel) => channel.id === id);
  if (!domain || !brand) return undefined;
  if (brand.officialDomains.some((official) => domain === official || domain.endsWith(`.${official}`))) return undefined;

  // Real companies also use secondary domains, so only clear cases are high risk.
  return mismatch(name, domain, isBaitSender(domain));
}

const isBaitSender = (domain: string) => FREE_MAIL.test(domain) || analyzeUrl(domain).riskPoints >= 20;

function mismatch(name: string, domain: string, clear: boolean): RiskSignal {
  return {
    code: 'email_sender_mismatch',
    category: 'impersonation',
    severity: clear ? 'high' : 'medium',
    weight: clear ? 48 : 22,
    title: 'Remetente diferente do nome mostrado',
    explanation: `O e-mail diz ser de "${name.slice(0, 60)}", mas veio de ${domain}, que não é um endereço oficial conhecido.`,
    source: 'local',
  };
}

const decode = (value: string) =>
  value
    .replace(/&#x([0-9a-f]{1,6});/gi, (_m, hex: string) => String.fromCodePoint(Math.min(parseInt(hex, 16), 0x10ffff)))
    .replace(/&#(\d{1,7});/g, (_m, dec: string) => String.fromCodePoint(Math.min(Number(dec), 0x10ffff)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');

const withoutTags = (html: string) => decode(html.replace(/<[^>]*>/g, ' ')).replace(/[ \t]+/g, ' ').trim();

function inspectLinks(html: string) {
  const hidden = new Set<string>();
  let signal: RiskSignal | undefined;
  let checked = 0;
  for (const [, attributes = '', label = ''] of html.matchAll(/<a\b([^>]{0,4000})>([\s\S]{0,4000}?)<\/a>/gi)) {
    if (++checked > 200) break;
    const href = decode(attributes.match(/\bhref\s*=\s*["']?([^"'\s>]+)/i)?.[1] ?? '');
    if (!/^https?:\/\//i.test(href)) continue;
    const target = analyzeUrl(href);
    if (target.riskPoints >= 20 && hidden.size < 5) hidden.add(href.slice(0, 300));

    const shown = withoutTags(label).match(/(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})/i)?.[1];
    if (!signal && shown && findOfficialDomainOwner(shown) && !target.isOfficial) {
      signal = {
        code: 'email_link_mismatch',
        category: 'link',
        severity: 'high',
        weight: 46,
        title: 'Link que mostra um endereço e abre outro',
        explanation: `O texto mostra ${shown.toLowerCase()}, mas o link abre ${target.hostname}.`,
        source: 'url',
      };
    }
  }
  return { hidden: [...hidden], signal };
}

function attachmentSignal(names: string[]): RiskSignal | undefined {
  const program = names.find((name) => /\.(?:apk|exe|scr|js|vbs|bat|cmd|msi|iso|lnk|html?|docm|xlsm)$/i.test(name.trim()));
  const packed = names.find((name) => /\.(?:zip|rar|7z)$/i.test(name.trim()));
  const name = program ?? packed;
  if (!name) return undefined;
  return {
    code: 'email_risky_attachment',
    category: 'link',
    severity: program ? 'high' : 'medium',
    weight: program ? 46 : 22,
    title: 'Anexo que pode ser perigoso',
    explanation: `O arquivo "${name.slice(0, 60)}" pode instalar um programa ou abrir uma página falsa. Não abra.`,
    source: 'local',
  };
}

function toReply(kind: EmailReply['kind'], message: string, analysis?: AnalysisResult): EmailReply {
  const escaped = message.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return {
    kind,
    analysis,
    replyText: message.replace(/\*([^*\n]+)\*/g, '$1'),
    replyHtml: `<div style="font-family:Arial,sans-serif;font-size:18px;line-height:1.5;color:#1b1b1b">${escaped
      .replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>')}</div>`,
  };
}

const EMAIL_WELCOME = [
  'Olá! Eu sou o *É Golpe?* 🛡️',
  '',
  'Recebeu um e-mail estranho? Toque em *Encaminhar* e mande para este endereço. Eu respondo dizendo se há sinais de golpe.',
  '',
  'Você também pode mandar um print. Antes de saber a resposta, não clique em links, não abra anexos e não pague nada.',
  '',
  '🔒 Eu *nunca* peço senha, CPF, código ou dados do banco. Uma IA do Google pode ler o que você enviar. Não mande documentos.',
].join('\n');

export async function analyzeEmail(input: EmailInput, options: AnalyzeOptions = {}): Promise<EmailReply> {
  const { note, forwarded, senderName, senderAddress } = splitForwardedEmail(input.text || withoutTags(input.html));

  // Only the person's own words can report an emergency, never the forwarded e-mail.
  const emergency = detectEmergency(note);
  if (emergency) return toReply('emergency', formatEmergencyMessage(emergency));

  const hasContent = Boolean(forwarded || input.image || input.attachments.length);
  if (!hasContent && (!note || isGreetingOrHelp(note))) return toReply('welcome', EMAIL_WELCOME);

  const links = inspectLinks(input.html);
  const extraSignals = [senderSignal(senderName, senderAddress), links.signal, attachmentSignal(input.attachments)].filter(
    (signal): signal is RiskSignal => Boolean(signal)
  );
  const subject = input.subject.replace(/^(?:\s*(?:fwd?|enc|re|res)\s*:)+/i, '').trim();
  const body = (forwarded ? `${note}\n${forwarded}` : note).slice(0, MAX_TEXT);
  const extraLinks = links.hidden.filter((link) => !body.includes(link));
  const text = [subject && `Assunto: ${subject}`, body, ...extraLinks].filter(Boolean).join('\n').trim() || 'E-mail sem texto';

  const analysis = await analyzeMessage(
    {
      text,
      image: input.image && { buffer: Buffer.from(input.image.base64, 'base64'), mimeType: input.image.mimeType },
      isForwarded: Boolean(forwarded),
      extraSignals,
    },
    options
  );
  const notice = input.attachments.length
    ? '\n\n📎 *Anexos:* eu não abro anexos. Não abra o arquivo antes de confirmar com quem enviou, por um telefone que você já conhecia.'
    : '';
  return toReply('analysis', analysis.formattedMessage + notice, analysis);
}
