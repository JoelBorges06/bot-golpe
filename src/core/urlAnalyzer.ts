import { findOfficialDomainOwner } from './officialChannels.js';
import type { UrlFinding } from './types.js';

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'is.gd',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
  'tiny.cc',
  'ow.ly',
  'goo.gl',
  's.id',
  'encurtador.com.br',
  'bityli.com',
  'linktr.ee',
  'abre.ai',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'site',
  'online',
  'buzz',
  'icu',
  'vip',
  'shop',
  'club',
  'link',
  'info',
  'live',
  'work',
  'rest',
  'support',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'cfd',
  'sbs',
  'lat',
  'lol',
  'store',
  'website',
  'space',
  'fun',
]);

// Everyday words that also name an institution (recipe sites, water tanks, rescue groups)
const AMBIGUOUS_TOKENS = new Set(['receita', 'caixa', 'zap', 'resgate', 'livelo', 'olx']);

const LURE_WORDS =
  /cpf|pix|bloque|regular|multa|taxa|resgat|atualiz|banco|senha|premio|prêmio|saque|cartao|cartão|pedagio|auxilio|beneficio|recadastr|seguranca|recurso|liberac|pagamento|oferta|promo|rastre|taxad|federal|consulta|pontos/;

const BRAND_CHECKS: Array<{ brand: string; tokens: string[]; officialDomains: string[] }> = [
  { brand: 'Receita Federal / Gov.br', tokens: ['receita', 'govbr', 'gov-br', 'e-cac', 'ecac', 'cpf-', '-cpf', 'regulariza'], officialDomains: ['gov.br'] },
  { brand: 'INSS', tokens: ['inss', 'meuinss', 'meu-inss', 'provadevida'], officialDomains: ['gov.br'] },
  { brand: 'Caixa Econômica', tokens: ['caixa', 'fgts', 'bolsafamilia', 'caixatem'], officialDomains: ['caixa.gov.br', 'gov.br'] },
  { brand: 'Banco do Brasil', tokens: ['bancodobrasil', 'banco-do-brasil', 'ourocard', 'bb-'], officialDomains: ['bb.com.br'] },
  { brand: 'Itaú', tokens: ['itau', 'itaú', 'personnalite'], officialDomains: ['itau.com.br', 'itaucard.com.br'] },
  { brand: 'Bradesco', tokens: ['bradesco'], officialDomains: ['bradesco.com.br'] },
  { brand: 'Santander', tokens: ['santander'], officialDomains: ['santander.com.br'] },
  { brand: 'Nubank', tokens: ['nubank', 'nuconta'], officialDomains: ['nubank.com.br', 'nu.com'] },
  { brand: 'Correios', tokens: ['correios', 'rastreio-correios', 'taxacorreios'], officialDomains: ['correios.com.br'] },
  { brand: 'Banco Central / Valores a Receber', tokens: ['bacen', 'bcb', 'valoresareceber', 'valores-a-receber', 'resgate'], officialDomains: ['bcb.gov.br'] },
  { brand: 'Serasa', tokens: ['serasa', 'limpanome'], officialDomains: ['serasa.com.br'] },
  { brand: 'Detran', tokens: ['detran', 'cnh-'], officialDomains: ['gov.br'] },
  { brand: 'WhatsApp', tokens: ['whatsapp', 'whats-', 'zap'], officialDomains: ['whatsapp.com', 'whatsapp.net', 'wa.me'] },
  { brand: 'Netflix', tokens: ['netflix'], officialDomains: ['netflix.com'] },
  { brand: 'Mercado Livre / Mercado Pago', tokens: ['mercadolivre', 'mercado-livre', 'mercadopago', 'mercado-pago'], officialDomains: ['mercadolivre.com.br', 'mercadolivre.com', 'mercadopago.com.br', 'mercadopago.com'] },
  { brand: 'Shopee', tokens: ['shopee'], officialDomains: ['shopee.com.br', 'shopee.com'] },
  { brand: 'Magazine Luiza', tokens: ['magalu', 'magazineluiza', 'magazine-luiza'], officialDomains: ['magazineluiza.com.br', 'magalu.com', 'magalu.com.br'] },
  { brand: 'Livelo', tokens: ['livelo'], officialDomains: ['livelo.com.br'] },
  { brand: 'OLX', tokens: ['olx'], officialDomains: ['olx.com.br', 'olx.com'] },
  { brand: 'PicPay', tokens: ['picpay'], officialDomains: ['picpay.com', 'picpay.com.br'] },
  { brand: 'PagBank / PagSeguro', tokens: ['pagbank', 'pagseguro'], officialDomains: ['pagbank.com.br', 'pagseguro.com.br', 'pagseguro.uol.com.br', 'pagseguro.com'] },
];

const URL_REGEX =
  /(?:https?:\/\/[^\s<>"{}|\\^`]+|www\.[^\s<>"{}|\\^`]+|\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.(?:com\.br|gov\.br|org\.br|net\.br|com|net|org|app|store|pro|dev|page|website|space|fun|tech|digital|cloud|xyz|top|click|site|online|buzz|icu|vip|shop|club|link|info|live|work|rest|support|tk|ml|ga|cf|gq|cfd|sbs|lat|lol|ly|co|gd|gy|at|cc|ai|me|io|br)(?![a-z0-9-]|\.[a-z0-9])(?:\/[^\s<>"{}|\\^`]*)?)/gi;

const SAFE_COMMON_SUFFIXES = new Set(['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'yahoo.com.br', 'uol.com.br', 'bol.com.br', 'icloud.com']);

function cleanTrailingPunctuation(raw: string): string {
  return raw.replace(/[),.;:!?\]'"»]+$/g, '');
}

function isIpHostname(hostname: string): boolean {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    return hostname.split('.').every((part) => Number(part) >= 0 && Number(part) <= 255);
  }
  return hostname.startsWith('[') && hostname.endsWith(']');
}

/** An ambiguous word only counts when the rest of the address also looks like bait. */
function imitatesBrand(address: string, host: string, tokens: string[], suspiciousTld: boolean): boolean {
  return tokens.some((token) => {
    if (!address.includes(token)) return false;
    if (!AMBIGUOUS_TOKENS.has(token)) return true;
    return suspiciousTld || LURE_WORDS.test(host.replace(token, ' ')) || !/\.(?:br|com|org|net)$/.test(host);
  });
}

const AMAZON_SITE = /(?:^|\.)amazon\.(?:com|com\.br|es|pt|it|fr|de|co\.uk|com\.mx|ca)$/;
/** Names long and unusual enough that one wrong letter is not another real word. */
const TYPO_NAMES = ['nubank', 'bradesco', 'santander', 'netflix', 'mercadolivre', 'mercadopago', 'whatsapp', 'magazineluiza'];
const DIGIT_NAMES = [...TYPO_NAMES, 'amazon', 'shopee', 'correios', 'itau', 'caixa', 'serasa', 'magalu', 'picpay'];
const DIGIT_LETTERS: Record<string, string[]> = { '0': ['o'], '1': ['l', 'i'], '3': ['e'], '4': ['a'], '5': ['s'] };

function oneLetterAway(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  const restA = a.slice(start);
  const restB = b.slice(start);
  return (
    restA.slice(1) === restB.slice(1) ||
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

/** Finds names such as "nubnak" and "amaz0n", which read like the real one at a glance. */
function findLookalike(host: string): string | undefined {
  for (const part of host.split('.').slice(0, -1).flatMap((label) => label.split('-'))) {
    if (part === 'amazon' && !AMAZON_SITE.test(host)) return 'amazon';
    const typo = TYPO_NAMES.find((name) => oneLetterAway(part, name));
    if (typo) return typo;
    if (!/[01345]/.test(part) || part.length > 20) continue;
    let spellings = [''];
    for (const char of part) spellings = spellings.flatMap((s) => (DIGIT_LETTERS[char] ?? [char]).map((c) => s + c)).slice(0, 64);
    const disguised = DIGIT_NAMES.find((name) => spellings.includes(name));
    if (disguised) return disguised;
  }
  return undefined;
}

function isDomainOfficial(hostname: string, officialDomains: string[]): boolean {
  const clean = hostname.toLowerCase().replace(/^www\./, '');
  return officialDomains.some((d) => clean === d || clean.endsWith(`.${d}`));
}

export function extractUrls(text: string): string[] {
  const found = new Set<string>();
  const matches = text.match(URL_REGEX) ?? [];

  for (const rawMatch of matches) {
    const cleaned = cleanTrailingPunctuation(rawMatch);
    if (!cleaned) continue;

    // Ignore email addresses like nome@gmail.com
    const idx = text.indexOf(rawMatch);
    if (idx > 0 && text[idx - 1] === '@') continue;

    const lower = cleaned.toLowerCase();
    if (SAFE_COMMON_SUFFIXES.has(lower)) continue;

    found.add(cleaned);
  }

  return Array.from(found);
}

export function analyzeUrl(rawUrl: string): UrlFinding {
  const trimmed = cleanTrailingPunctuation(rawUrl.trim());
  const hasProtocol = /^https?:\/\//i.test(trimmed);
  const normalized = hasProtocol ? trimmed : `https://${trimmed}`;

  let hostname = '';
  let pathname = '';
  let protocol = 'https:';
  let hidesHost = false;

  try {
    const parsed = new URL(normalized);
    hostname = parsed.hostname.toLowerCase();
    pathname = parsed.pathname.toLowerCase();
    protocol = parsed.protocol.toLowerCase();
    hidesHost = parsed.username.includes('.');
  } catch {
    hostname = trimmed.toLowerCase().split('/')[0] ?? trimmed.toLowerCase();
  }

  const hostWithoutWww = hostname.replace(/^www\./, '');
  const officialOwner = findOfficialDomainOwner(hostWithoutWww);
  const isOfficial = Boolean(officialOwner);
  const isShortener = URL_SHORTENERS.has(hostWithoutWww);
  const isIpAddress = isIpHostname(hostWithoutWww);
  const isHttpOnly = hasProtocol && protocol === 'http:';
  const isPunycode = hostname.includes('xn--');

  const tldParts = hostWithoutWww.split('.');
  const lastTld = tldParts[tldParts.length - 1] ?? '';
  const suspiciousTld = SUSPICIOUS_TLDS.has(lastTld) ? `.${lastTld}` : undefined;

  let impersonatedBrand: string | undefined;
  let suspiciousSubdomainTrick = false;

  if (!isOfficial) {
    const fullCheck = `${hostWithoutWww}${pathname}`;
    for (const check of BRAND_CHECKS) {
      if (isDomainOfficial(hostWithoutWww, check.officialDomains)) continue;
      if (imitatesBrand(hostWithoutWww, hostWithoutWww, check.tokens, Boolean(suspiciousTld))) {
        impersonatedBrand = check.brand;
        break;
      }
      // Check path-only impersonation combined with suspicious domain hints
      if (
        (suspiciousTld || isShortener || isIpAddress || isHttpOnly || hostWithoutWww.includes('-')) &&
        imitatesBrand(fullCheck, hostWithoutWww, check.tokens, Boolean(suspiciousTld))
      ) {
        impersonatedBrand = check.brand;
        break;
      }
    }

    impersonatedBrand ??= findLookalike(hostWithoutWww);

    // Detects tricks like "gov.br.golpe.com" or "bb.com.br.atualiza.xyz"
    if (
      /\.(gov|com)\.br\./.test(hostWithoutWww) ||
      /^gov\.br\./.test(hostWithoutWww) ||
      // Newsletters and stores commonly use one or two subdomains
      tldParts.length - (/\.(?:com|gov|org|net|edu|jus|leg)\.br$/.test(hostWithoutWww) ? 3 : 2) >= 3
    ) {
      suspiciousSubdomainTrick = true;
    }
  }

  const reasons: string[] = [];
  let riskPoints = 0;

  if (isIpAddress) {
    riskPoints += 45;
    reasons.push('O link usa números (endereço IP) em vez do nome oficial de uma empresa ou órgão.');
  }

  if (hidesHost) {
    riskPoints += 45;
    reasons.push(`O link começa com um nome conhecido, mas na verdade abre ${hostWithoutWww}.`);
  }

  if (isPunycode) {
    riskPoints += 40;
    reasons.push('O endereço usa letras disfarçadas para imitar um site conhecido.');
  }

  if (impersonatedBrand) {
    riskPoints += 45;
    reasons.push(`O endereço parece imitar "${impersonatedBrand}", mas NÃO é o site oficial.`);
  }

  if (suspiciousSubdomainTrick) {
    riskPoints += 35;
    reasons.push('O endereço mistura vários nomes e pontos para tentar parecer oficial.');
  }

  if (suspiciousTld) {
    riskPoints += 25;
    reasons.push(`O link termina com "${suspiciousTld}", muito comum em sites falsos.`);
  }

  if (isShortener) {
    riskPoints += 20;
    reasons.push('O link está encurtado e esconde o endereço verdadeiro do site.');
  }

  if (isHttpOnly && !isOfficial) {
    riskPoints += 15;
    reasons.push('O link usa conexão antiga sem proteção (http em vez de https).');
  }

  if (
    !isOfficial &&
    !impersonatedBrand &&
    LURE_WORDS.test(hostWithoutWww) &&
    ((hostWithoutWww.includes('-') && /cpf|pix|bloque|regular|multa|taxa|resgat|atualiz|banco|senha|premio|prêmio|saque|cartao|cartão|pedagio|auxilio/.test(hostWithoutWww)) ||
      !/\.(?:br|com|org|net)$/.test(hostWithoutWww))
  ) {
    riskPoints += 35;
    reasons.push('O endereço usa palavras de cobrança, bloqueio ou prêmio, mas não é de um órgão ou empresa conhecida.');
  }

  // Never penalize official domains unless somehow they use http-only with warning
  if (isOfficial) {
    riskPoints = 0;
  }

  return {
    raw: trimmed,
    normalized,
    hostname: hostWithoutWww,
    isOfficial,
    officialInstitution: officialOwner?.name,
    isShortener,
    isIpAddress,
    isHttpOnly,
    isPunycode,
    suspiciousTld,
    impersonatedBrand,
    suspiciousSubdomainTrick,
    riskPoints,
    reasons,
  };
}

export function analyzeUrlsInText(text: string): UrlFinding[] {
  const urls = extractUrls(text);
  return urls.map((url) => analyzeUrl(url));
}
