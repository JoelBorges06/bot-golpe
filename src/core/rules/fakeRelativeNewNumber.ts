import type { HeuristicRule } from './index.js';

export const fakeRelativeNewNumber: HeuristicRule = {
  code: 'fake_relative_new_number',
  category: 'social_engineering',
  severity: 'high',
  weight: 32,
  title: 'Possível golpe do "novo número" / falso parente',
  explanation: 'Golpistas se passam por filho, neto ou parente dizendo que trocaram de número e logo depois pedem dinheiro emprestado ou pagamento urgente.',
  patterns: [
    /\b(?:(?:adivinha|adivinhe) quem (?:e|fala)|(?:sabe|lembra) quem (?:esta|ta) falando)\b.{0,140}\b(?:precis\w+|pix|dinheiro|reais|emprest\w+|pagar)\b/,
    /^\W*(?:(?:oi|ola|bom dia|boa tarde|boa noite)\W+)?(?:mae|mamae|pai|papai|vo|vovo|tia|tio)\b(?=.*\b(?:transfere|transfira|paga|pague|deposita|manda|faz um pix)\b)(?=.*\b(?:te (?:pago|devolvo|(?:mando|passo) (?:de volta|depois|o dinheiro|amanha|mais tarde))|(?:celular|telefone) d[eo] (?:um |uma )?(?:colega|amig[oa]|conhecid[oa])|(?:deu|sem|estourou o) limite)\b)/,
    /^(?=.*\b(?:meu|esse|este|aqui)\b.{0,12}\b(?:zap|whats|whatsapp|numero|contato) (?:e )?(?:novo|outro)\b)(?=.*\b(?:precis\w+|ajuda|conta|boleto|pix|emprest\w+)\b)/,
    /\b(?:esse|este|aqui) (?:agora )?e (?:o )?(?:meu )?(?:novo numero|numero novo|contato novo)\b/,
    /\b(?:celular|telefone|pix|conta) d(?:e|o|a) (?:um |uma |meu |minha )?(?:amig[oa]|colega|vizinh[oa])\b.{0,60}\b(?:manda|mande|preciso|pix|depois (?:eu )?(?:te )?explico)\b/,
    /(?<!nao )\b(?:mudei|mudou|troquei|trocou) de (?:numero|telefone|zap)\b.{0,110}\b(?:salva|salve|favor|preciso|precisando|pix)\b/,
    /\b(?:numero|contato|telefone|celular) (?:provisorio|temporario|emprestado)\b/,
    /\b(?:anota|anote|salva|salve)\b.{0,20}\b(?:contato|numero) novo\b/,
    /\b(?:celular|telefone)\b.{0,60}\b(?:usando|falando|to n?esse)\b.{0,25}\b(?:por enquanto|do conserto|desse aqui|outro (?:numero|aparelho))\b/,
    /\b(mae|pai|vo|vovo|tia|tio)\b.{0,60}\b(meu novo numero|meu numero novo|(?:mudei|troquei) de (?:numero|telefone)|perdi (o |meu )?celular|troquei de chip)\b/,
    /\b(oi|ola)\s*(mae|pai|vo|vovo|tia|tio|filho|filha)\b.{0,60}\b(numero\s+novo|troquei\s+de\s+numero|mudei\s+de\s+numero|chip\s+novo|salva\s+ai|agenda|quebrou)\b/,
    /\b(numero\s+novo|troquei\s+de\s+numero|mudei\s+de\s+numero)\b.{0,60}\b(preciso|consegue|paga|pix|empresta|boleto|ajuda|emergencia|banco)\b/,
    /\b(to\s+sem\s+limite|meu\s+app\s+bloqueou|meu\s+banco\s+deu\s+erro|depois\s+te\s+devolvo|te\s+pago\s+amanha)\b/,
  ],
};
