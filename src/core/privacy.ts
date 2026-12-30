import type { PrivacyReport } from './types.js';

const CPF_REGEX = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const CARD_REGEX = /\b(?:\d[ -]*?){13,19}\b/g;
const PASSWORD_LINE_REGEX = /(minha\s+senha\s*(?:é|e|:)?\s*)([^\s,;]{3,})/gi;
// Other ways of telling a password. A digit is required, so "a senha é pessoal" stays readable
const PASSWORD_VALUE_REGEX =
  /(\bsenha(?:\s+d[aeo]s?(?:\s+(?:meu|minha))?\s+[\p{L}-]+){0,3}\s*(?:é|eh|e|:|=)?\s*)((?=[^\s,;]*\d)(?!https?:|www\.|[^\s,;]*[\p{L}\d]\.\p{L}{2,}(?:[/?#:.]|$|[\s,;]))[^\s,;]{3,})/giu;
const CVV_REGEX = /(\b(?:cvv|cvc|código de segurança|codigo de seguranca)\s*(?:do\s+cart[ãa]o\s*)?(?:é|eh|e|:|=)?\s*)(\d{3,4})(?!\d)/gi;
const SMS_CODE_REGEX = /((?:código|codigo|token|otp)\s*(?:(?:de\s*verificação|do\s*whatsapp|sms)\s*)?(?:é|e|:)?\s*)(\d{4,8})\b/gi;

function isValidCpfFormat(digits: string): boolean {
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
  let rev = (sum * 10) % 11;
  if (rev === 10) rev = 0;
  if (rev !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
  rev = (sum * 10) % 11;
  if (rev === 10) rev = 0;
  return rev === Number(digits[10]);
}

function luhnCheck(num: string): boolean {
  if (num.length < 13 || num.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let digit = Number(num[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * Masks accidentally shared personal data (CPF, card number, password, SMS code)
 * before sending text to an external AI provider or keeping it in memory.
 */
export function sanitizeSensitiveData(text: string): PrivacyReport {
  let sanitized = text;
  const redactedSet = new Set<string>();

  sanitized = sanitized.replace(CPF_REGEX, (match) => {
    const digits = match.replace(/\D/g, '');
    const formattedLooksLikeCpf = match.includes('.') && match.includes('-');
    if (isValidCpfFormat(digits) || formattedLooksLikeCpf) {
      redactedSet.add('CPF');
      return '[CPF PROTEGIDO]';
    }
    return match;
  });

  sanitized = sanitized.replace(CARD_REGEX, (match) => {
    const digits = match.replace(/\D/g, '');
    if (luhnCheck(digits)) {
      redactedSet.add('número de cartão');
      return '[CARTÃO PROTEGIDO]';
    }
    return match;
  });

  sanitized = sanitized.replace(PASSWORD_LINE_REGEX, (_match, prefix: string) => {
    redactedSet.add('senha');
    return `${prefix}[SENHA PROTEGIDA]`;
  });

  sanitized = sanitized.replace(PASSWORD_VALUE_REGEX, (_match, prefix: string) => {
    redactedSet.add('senha');
    return `${prefix}[SENHA PROTEGIDA]`;
  });

  sanitized = sanitized.replace(CVV_REGEX, (_match, prefix: string) => {
    redactedSet.add('código de segurança do cartão');
    return `${prefix}[CÓDIGO PROTEGIDO]`;
  });

  sanitized = sanitized.replace(SMS_CODE_REGEX, (match, prefix: string, code: string) => {
    // Only mask when it looks explicitly like the user sharing a code
    const lowerPrefix = prefix.toLowerCase();
    if (lowerPrefix.includes('é') || lowerPrefix.includes('e') || lowerPrefix.includes(':') || code.length === 6) {
      redactedSet.add('código de verificação');
      return `${prefix}[CÓDIGO PROTEGIDO]`;
    }
    return match;
  });

  const redactedTypes = Array.from(redactedSet);
  return {
    sanitizedText: sanitized,
    containedSensitiveData: redactedTypes.length > 0,
    redactedTypes,
  };
}
