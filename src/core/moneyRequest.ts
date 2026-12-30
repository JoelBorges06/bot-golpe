/**
 * Asks the reader for money, in text already lowercased and without accents.
 * Someone telling the bot about their own trouble does not ask it for a Pix.
 */
const ASKS =
  '(?:(?<!nao |nunca |jamais |(?:pra|para|que) eu )\\b(?:faz|faca|manda|mande|envia|envie|transfere|transfira|deposita|deposite|empresta|empreste)(?: (?:me|ai|um|uma|o|esse|uns|algum|pra mim|para mim))* (?:pix|dinheiro|transferencia|deposito)\\b' +
  '|(?<!nao |nunca |jamais )\\b(?:manda|mande|envia|envie|transfere|transfira|deposita|deposite|empresta|empreste)(?: (?:me|ai|uns|pra mim|para mim))* (?:r\\$ ?)?\\d[\\d.,]* ?(?:reais|mil|conto)\\b' +
  '|\\bajud\\w+ com (?:um pix|algum dinheiro|r\\$|(?:uns )?\\d{2,})' +
  '|\\b(?:pode|poderia|consegue|tem como|da pra|da para)(?: me (?:emprestar|arrumar|adiantar|transferir|depositar|mandar|enviar|fazer)| (?:emprestar|adiantar))\\b.{0,15}(?:\\bpix\\b|\\bdinheiro\\b|r\\$|\\d)' +
  '|\\b(?:pode|poderia|consegue|tem como|da pra|da para) (?:fazer|mandar|enviar|transferir|depositar) (?:um |uns |algum |r\\$ ?)?(?:pix|dinheiro|\\d).{0,20}\\b(?:pra|para) mim\\b' +
  '|\\bprecis(?:o|ando) de (?:uns |r\\$ ?)?\\d[\\d.,]* ?(?:mil )?(?:reais|mil|conto)\\b(?! (?:de volta|que (?:estava|tinha|sumi|era)\\w*)))';

const TROUBLE =
  '\\b(?:roub\\w+|furt\\w+|assaltad[oa]|assaltaram|clon(?:ado|ada|aram)|invadi\\w+|hacke\\w+|ameacad[oa]|ameacando|bloquead[oa]|bloqueou|bloquearam|perdi)\\b';

/** The writer describes what somebody else asked for, as a real victim does. */
const REPORTED =
  /\b(?:ped(?:iu|iram|indo|em|e)|diz(?:endo|em)?|disse(?:ram)?|fal(?:ou|aram|ando)|mand(?:ou|aram|ando)|golpistas?|bandidos?|ladrao|ladroes)\b/;

const MONEY_REQUEST = new RegExp(ASKS);
export const TROUBLE_AND_MONEY_REQUEST = new RegExp(`^(?=.*${TROUBLE})(?=.*${ASKS})`);

/** Who already paid, or asks how to undo it, is telling their own story. */
const OWN_LOSS =
  /\b(?:fiz|mandei|enviei|paguei|transferi|depositei|passei|cliquei|de volta|devolv\w+|recuper\w+|estorn\w+|como (?:eu )?(?:faco|fazer|faz|posso|bloque\w+))\b/;

const DEVOLVE_PROMISE = /\b(?:eu )?(?:te |lhe )?devolvo\b/g;

export function asksReaderForMoney(normalizedText: string): boolean {
  const line = normalizedText.replace(/\s+/g, ' ');
  if (!TROUBLE_AND_MONEY_REQUEST.test(line) || OWN_LOSS.test(line.replace(DEVOLVE_PROMISE, ' '))) return false;
  // "A polícia pediu para esperar. Me empresta 400?" reports one thing and asks for another
  return line.split(/[.!?]+ /).some((sentence) => MONEY_REQUEST.test(sentence) && !REPORTED.test(sentence));
}
