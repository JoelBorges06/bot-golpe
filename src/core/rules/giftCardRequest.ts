import type { HeuristicRule } from './index.js';

export const giftCardRequest: HeuristicRule = {
  code: 'gift_card_request',
  category: 'payment',
  severity: 'high',
  weight: 50,
  title: 'Pedido de cartão-presente ou recarga',
  explanation: 'Quem pede números de cartão-presente ou recarga quase sempre é golpista. Esse dinheiro não volta.',
  patterns: [
    /(?<!nao |nunca )\b(?:compre|comprar|raspe)\b.{0,35}\b(?:gift ?cards?|(?:cartao|cartoes) (?:de )?(?:recarga|presente)|vales?[ -]presente)\b.{0,80}\b(?:foto|numeros?|codigos?|me (?:passe|mande|envie))\b/,
  ],
};
