/**
 * Asks the reader for money, in text already lowercased and without accents.
 * Someone telling the bot about their own trouble does not ask it for a Pix.
 */
const ASKS =
  '(?:(?<!nao |nunca |jamais |(?:pra|para|que) eu )\\b(?:faz|faca|manda|mande|envia|envie|transfere|transfira|deposita|deposite|empresta|empreste)(?: (?:me|ai|um|uma|o|esse|uns|algum|pra mim|para mim))* (?:pix|dinheiro|transferencia|deposito)\\b' +
  '|(?<!nao |nunca |jamais )\\b(?:manda|mande|envia|envie|transfere|transfira|deposita|deposite|empresta|empreste)(?: (?:me|ai|uns|pra mim|para mim))* (?:r\\$ ?)?\\d[\\d.,]* ?(?:reais|mil|conto)\\b' +
  '|\\bajud\\w+ com\\b.{0,12}(?:\\bpix\\b|\\bdinheiro\\b|r\\$|\\d)' +
  '|\\b(?:pode|poderia|consegue|tem como|da pra|da para)(?: me (?:emprestar|arrumar|adiantar|transferir|depositar|mandar|enviar|fazer)| (?:emprestar|adiantar))\\b.{0,15}(?:\\bpix\\b|\\bdinheiro\\b|r\\$|\\d)' +
  '|\\b(?:fazer|mandar|enviar|transferir|depositar)\\b.{0,25}\\b(?:pra|para) mim\\b' +
  '|\\bprecis(?:o|ando) (?:de|que)\\b.{0,12}\\d[\\d.,]* ?(?:reais|mil|conto)\\b)';

const TROUBLE =
  '\\b(?:roub\\w+|furt\\w+|assaltad[oa]|assaltaram|clon(?:ado|ada|aram)|invadi\\w+|hacke\\w+|ameacad[oa]|ameacando|bloquead[oa]|bloqueou|bloquearam|perdi)\\b';

/** The writer describes what somebody else asked for, as a real victim does. */
const REPORTED =
  /\b(?:ped(?:iu|iram|indo|em|e)|diz(?:endo|em)?|disse(?:ram)?|fal(?:ou|aram|ando)|golpes?|golpistas?|bandidos?)\b/;

export const TROUBLE_AND_MONEY_REQUEST = new RegExp(`^(?=.*${TROUBLE})(?=.*${ASKS})`);

export function asksReaderForMoney(normalizedText: string): boolean {
  const line = normalizedText.replace(/\s+/g, ' ');
  return TROUBLE_AND_MONEY_REQUEST.test(line) && !REPORTED.test(line);
}
