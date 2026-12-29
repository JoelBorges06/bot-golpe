import type { HeuristicRule } from './index.js';

export const debtCollectionPressure: HeuristicRule = {
  code: 'debt_collection_pressure',
  category: 'urgency',
  severity: 'medium',
  weight: 25,
  title: 'Pressão para fechar acordo sob ameaça de restrição',
  explanation: 'Verifique a origem da dívida com o credor por um canal conhecido. A ameaça de protesto não comprova que a cobrança é verdadeira.',
  patterns: [
    /\bdivida\b.{0,60}\b(?:[5-9]\d) ?% de desconto\b/,
    /\bprotesto\b.{0,40}\b(?:quite|pague(?! atencao)|regularize)\b/,
    /\bagendad[oa]\b.{0,70}\bprotesto\b.{0,55}\b(restricao|penhora|bloqueio)\b/,
    /\b(formalize|faca|feche)\b.{0,18}\bacordo\b.{0,38}\bhoje\b.{0,50}\b(bloqueio|medidas judiciais|penhora|protesto)\b/,
    /\b(acao|cobranca|processo) extrajudicial\b.{0,80}\b(paralise|evite|suspenda)\b.{0,45}\b(negativacao|ajuizamento|bloqueio)\b/,
  ],
};
