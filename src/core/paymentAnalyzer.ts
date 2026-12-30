export interface PixAnalysis {
  kind: 'pix_copia_e_cola';
  crcValid: boolean;
  recipientName?: string;
  recipientCity?: string;
  amount?: number;
  txId?: string;
  pixKeyHint?: string;
  warnings: string[];
  riskPoints: number;
}

export interface BoletoAnalysis {
  kind: 'boleto';
  digitsLength: number;
  isValidLength: boolean;
  checkDigitsFail: boolean;
  bankCode?: string;
  bankName?: string;
  isTaxOrUtility: boolean;
  amount?: number;
  warnings: string[];
  riskPoints: number;
}

export type PaymentFinding = PixAnalysis | BoletoAnalysis;

const BANK_CODES: Record<string, string> = {
  '001': 'Banco do Brasil',
  '033': 'Santander',
  '077': 'Banco Inter',
  '104': 'Caixa Econômica Federal',
  '208': 'BTG Pactual',
  '212': 'Banco Original',
  '237': 'Bradesco',
  '260': 'Nubank',
  '290': 'PagSeguro / PagBank',
  '323': 'Mercado Pago',
  '336': 'C6 Bank',
  '341': 'Itaú',
  '380': 'PicPay',
  '422': 'Banco Safra',
  '748': 'Sicredi',
  '756': 'Sicoob',
};

const KNOWN_INSTITUTION_KEYWORDS: Array<{ keyword: string; expectedNames: string[] }> = [
  { keyword: 'receita federal', expectedNames: ['receita', 'tesouro', 'fazenda', 'darf', 'uniao', 'união'] },
  { keyword: 'inss', expectedNames: ['inss', 'previdencia', 'previdência', 'tesouro', 'gps'] },
  { keyword: 'correios', expectedNames: ['correios', 'ect'] },
  { keyword: 'detran', expectedNames: ['detran', 'secretaria', 'estado', 'fazenda'] },
  { keyword: 'caixa economica', expectedNames: ['caixa', 'cef'] },
  { keyword: 'caixa federal', expectedNames: ['caixa', 'cef'] },
  { keyword: 'caixa tem', expectedNames: ['caixa', 'cef'] },
  { keyword: 'banco do brasil', expectedNames: ['banco do brasil', 'bb '] },
  { keyword: 'itau', expectedNames: ['itau', 'itaú'] },
  { keyword: 'itaú', expectedNames: ['itau', 'itaú'] },
  { keyword: 'bradesco', expectedNames: ['bradesco'] },
  { keyword: 'santander', expectedNames: ['santander'] },
  { keyword: 'nubank', expectedNames: ['nubank', 'nu pagamentos'] },
];

const SUSPICIOUS_RECIPIENT_TERMS = [
  'intermediacao',
  'intermediação',
  'solucoes digitais',
  'soluções digitais',
  'pagamentos online',
  'gateway',
  'servicos digitais',
  'serviços digitais',
  'atendimento',
  'central',
  'regularizacao',
  'regularização',
  'despacho',
  'alfandega',
  'alfândega',
  'ltda me',
];

function computeCrc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function parseEmvTlv(data: string): Map<string, string> {
  const fields = new Map<string, string>();
  let idx = 0;
  while (idx + 4 <= data.length) {
    const id = data.slice(idx, idx + 2);
    const lenStr = data.slice(idx + 2, idx + 4);
    if (!/^\d{2}$/.test(lenStr)) break;
    const len = Number(lenStr);
    const start = idx + 4;
    const end = start + len;
    if (end > data.length) break;
    fields.set(id, data.slice(start, end));
    idx = end;
  }
  return fields;
}

function detectPixKeyHint(merchantAccountInfo: string | undefined): string | undefined {
  if (!merchantAccountInfo) return undefined;
  const sub = parseEmvTlv(merchantAccountInfo);
  const key = sub.get('01');
  if (key) {
    if (key.includes('@')) return 'e-mail';
    if (/^\+?\d{11,14}$/.test(key.replace(/[\s()-]/g, ''))) {
      return key.length === 11 ? 'CPF ou celular' : 'CNPJ ou telefone';
    }
    if (/^[0-9a-f-]{32,36}$/i.test(key)) return 'chave aleatória';
    return 'chave Pix';
  }
  if (sub.get('25')) return 'link de cobrança (Pix dinâmico)';
  return undefined;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** One character per UTF-8 byte, so lengths and the check can be computed over bytes. */
const asUtf8Bytes = (text: string) => Buffer.from(text, 'utf8').toString('latin1');
const fromUtf8Bytes = (bytes: string) => Buffer.from(bytes, 'latin1').toString('utf8');

/** Field sizes may count letters or bytes. The right reading ends exactly at the check field. */
function parsePixFields(payload: string): Map<string, string> {
  const byLetters = parseEmvTlv(payload);
  if (byLetters.has('63')) return byLetters;
  const byBytes = parseEmvTlv(asUtf8Bytes(payload));
  if (!byBytes.has('63')) return byLetters;
  return new Map([...byBytes].map(([id, value]) => [id, fromUtf8Bytes(value)]));
}

function hasValidCrc(payload: string): boolean {
  const body = payload.slice(0, -4);
  const expected = payload.slice(-4).toUpperCase();
  // Banks disagree on accents: some count each letter as one byte, others use UTF-8
  return [body, asUtf8Bytes(body)].some((version) => computeCrc16Ccitt(version) === expected);
}

function extractPixPayload(text: string): string | undefined {
  // Any printable character is allowed: "***" (no identifier) and "&" in names are common
  const candidate = text.match(/000201[\x20-\x7EÀ-ÿ]{30,}/)?.[0];
  if (!candidate) return undefined;
  // The first ending whose check matches is the real one; "6304" can also appear inside a field
  const endings = [...candidate.matchAll(/6304[0-9A-Fa-f]{4}/g)].map((m) => candidate.slice(0, m.index + 8));
  return endings.find(hasValidCrc) ?? endings[0];
}

export function analyzePixCopiaECola(text: string): PixAnalysis | null {
  const payload = extractPixPayload(text);
  if (!payload) return null;

  const crcValid = hasValidCrc(payload);

  const fields = parsePixFields(payload);
  const recipientName = fields.get('59')?.trim();
  const recipientCity = fields.get('60')?.trim();
  const rawAmount = fields.get('54');
  const amount = rawAmount && /^\d+(\.\d{1,2})?$/.test(rawAmount) ? Number(rawAmount) : undefined;
  const pixKeyHint = detectPixKeyHint(fields.get('26'));

  const additional = fields.get('62');
  const txId = additional ? parseEmvTlv(additional).get('05') : undefined;

  const warnings: string[] = [];
  let riskPoints = 0;

  if (!crcValid) {
    riskPoints += 35;
    warnings.push('O código Pix parece alterado ou corrompido (código de verificação inválido).');
  }

  const lowerContext = normalize(text);
  const lowerRecipient = normalize(recipientName ?? '');

  if (recipientName) {
    // Check mismatch between cited institution in text and actual Pix recipient
    for (const item of KNOWN_INSTITUTION_KEYWORDS) {
      if (lowerContext.includes(normalize(item.keyword))) {
        const matchesOfficial = item.expectedNames.some((expected) =>
          lowerRecipient.includes(normalize(expected))
        );
        if (!matchesOfficial) {
          riskPoints += 45;
          warnings.push(
            `A mensagem fala em "${item.keyword.toUpperCase()}", mas o Pix vai para "${recipientName}". Órgãos públicos e empresas sérias recebem em nome próprio.`
          );
          break;
        }
      }
    }

    if (SUSPICIOUS_RECIPIENT_TERMS.some((term) => lowerRecipient.includes(normalize(term)))) {
      riskPoints += 22;
      warnings.push(
        `O recebedor "${recipientName}" usa um nome genérico de intermediador ou cobrança, muito comum em golpes de falsa taxa.`
      );
    }
  }

  if (pixKeyHint === 'chave aleatória' && riskPoints === 0) {
    riskPoints += 12;
    warnings.push('O Pix usa uma chave aleatória. Antes de pagar, confira sempre o nome completo de quem vai receber.');
  }

  return {
    kind: 'pix_copia_e_cola',
    crcValid,
    recipientName,
    recipientCity,
    amount,
    txId,
    pixKeyHint,
    warnings,
    riskPoints,
  };
}

/** Check digit used in each of the three blocks of a typed bank boleto. */
function mod10(block: string): number {
  let total = 0;
  let factor = 2;
  for (const digit of [...block].reverse()) {
    const product = Number(digit) * factor;
    total += product > 9 ? product - 9 : product;
    factor = 3 - factor;
  }
  return (10 - (total % 10)) % 10;
}

function hasValidCheckDigits(line: string): boolean {
  return [[0, 9], [10, 20], [21, 31]].every(
    ([start, end]) => mod10(line.slice(start, end)) === Number(line[end as number])
  );
}

export function analyzeBoleto(text: string): BoletoAnalysis | null {
  // Match formatted or raw 44-48 digit boleto / utility bill lines
  const candidateMatches = text.match(/(?:\d[\s.\-]?){44,48}/g);
  if (!candidateMatches) return null;

  for (const raw of candidateMatches) {
    const digits = raw.replace(/\D/g, '');
    if (digits.length < 44 || digits.length > 48) continue;

    // Avoid falsely matching phone numbers/concatenated junk if too many spaces
    if (raw.length > digits.length + 14) continue;

    const isTaxOrUtility = digits.startsWith('8');
    const bankCode = isTaxOrUtility ? undefined : digits.slice(0, 3);
    const bankName = bankCode ? BANK_CODES[bankCode] : undefined;
    const isValidLength = isTaxOrUtility ? digits.length === 44 || digits.length === 48 : digits.length === 44 || digits.length === 47;

    let amount: number | undefined;
    if (!isTaxOrUtility && digits.length === 47) {
      const valueStr = digits.slice(37, 47);
      const cents = Number(valueStr);
      if (cents > 0) amount = cents / 100;
    } else if (!isTaxOrUtility && digits.length === 44) {
      const valueStr = digits.slice(9, 19);
      const cents = Number(valueStr);
      if (cents > 0) amount = cents / 100;
    }

    const warnings: string[] = [];
    let riskPoints = 0;

    if (!isValidLength) {
      riskPoints += 30;
      warnings.push('A linha digitável do boleto está com quantidade incomum de números — pode ter sido alterada.');
    }

    const checkDigitsFail = digits.length === 47 && !isTaxOrUtility && !hasValidCheckDigits(digits);
    if (checkDigitsFail) {
      riskPoints += 25;
      warnings.push('Os números de segurança deste boleto não conferem. Pode ser erro ao copiar ou boleto alterado. Não pague antes de confirmar com a empresa.');
    }

    if (bankCode && !bankName) {
      riskPoints += 18;
      warnings.push(`O código de banco (${bankCode}) não é dos bancos tradicionais mais comuns. Confira com cuidado o nome do beneficiário antes de pagar.`);
    }

    const lowerContext = normalize(text);
    if (isTaxOrUtility === false && (lowerContext.includes('receita federal') || lowerContext.includes('inss') || lowerContext.includes('detran'))) {
      riskPoints += 25;
      warnings.push('Guias oficiais de impostos e tributos costumam começar com o dígito 8 (ou ser emitidas no app oficial). Desconfie antes de pagar.');
    }

    if (riskPoints === 0) {
      warnings.push('Antes de confirmar o pagamento, confira no app do seu banco se o nome e CNPJ do beneficiário batem com a empresa verdadeira.');
    }

    return {
      kind: 'boleto',
      digitsLength: digits.length,
      isValidLength,
      checkDigitsFail,
      bankCode,
      bankName,
      isTaxOrUtility,
      amount,
      warnings,
      riskPoints,
    };
  }

  return null;
}

export function analyzePaymentsInText(text: string): PaymentFinding[] {
  const findings: PaymentFinding[] = [];
  const pix = analyzePixCopiaECola(text);
  if (pix) findings.push(pix);
  const boleto = analyzeBoleto(text);
  if (boleto) findings.push(boleto);
  return findings;
}
