import type { HeuristicRule } from './index.js';

export const fakeRelativeNewNumber: HeuristicRule = {
  code: 'fake_relative_new_number',
  category: 'social_engineering',
  severity: 'high',
  weight: 32,
  title: 'Possível golpe do "novo número" / falso parente',
  explanation: 'Golpistas se passam por filho, neto ou parente dizendo que trocaram de número e logo depois pedem dinheiro emprestado ou pagamento urgente.',
  patterns: [
    /\b(mae|pai|vo|vovo|tia|tio)\b.{0,60}\b(meu novo numero|meu numero novo|mudei de numero|perdi (o |meu )?celular|troquei de chip)\b/,
    /\b(oi|ola)\s*(mae|pai|vo|vovo|tia|tio|filho|filha)\b.{0,60}\b(numero\s+novo|troquei\s+de\s+numero|mudei\s+de\s+numero|chip\s+novo|salva\s+ai|agenda|quebrou)\b/,
    /\b(numero\s+novo|troquei\s+de\s+numero|mudei\s+de\s+numero)\b.{0,60}\b(preciso|consegue|paga|pix|empresta|boleto|ajuda|emergencia|banco)\b/,
    /\b(to\s+sem\s+limite|meu\s+app\s+bloqueou|meu\s+banco\s+deu\s+erro|depois\s+te\s+devolvo|te\s+pago\s+amanha)\b/,
  ],
};
