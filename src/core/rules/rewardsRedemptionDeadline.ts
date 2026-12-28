import type { HeuristicRule } from './index.js';

export const rewardsRedemptionDeadline: HeuristicRule = {
  code: 'rewards_redemption_deadline',
  category: 'prize',
  severity: 'medium',
  weight: 25,
  title: 'Oferta de resgate perto do vencimento',
  explanation: 'Confira se os pontos existem e quando vencem no aplicativo que você já usa para consultar seu saldo.',
  patterns: [
    /\b(pontos|milhas|pontuacao)\b.{0,60}\b(disponive(?:l|is) para resgate|resgate disponivel)\b.{0,35}\b(proxim[oa]s? de (expirar|vencer)|prestes a (expirar|vencer))\b/,
  ],
};
