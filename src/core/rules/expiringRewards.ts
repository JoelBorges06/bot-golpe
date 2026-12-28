import type { HeuristicRule } from './index.js';

export const expiringRewards: HeuristicRule = {
  code: 'expiring_rewards',
  category: 'prize',
  severity: 'high',
  weight: 48,
  title: 'Resgate de pontos com prazo e pedido de ação',
  explanation: 'Confira a validade dos pontos diretamente no aplicativo do programa, sem usar o endereço recebido.',
  patterns: [
    /\b(pontos|milhas|pontuacao|pts)\b.{0,55}\b(expiram?|expirando|vencem?|vencendo|a expirar)\b.{0,85}\b(acesse|resgate|troque|clique|acesse:|https?)\b/,
    /\b(resgate|troque)\b.{0,40}\b(pontos|milhas|pts)\b.{0,35}\b(expiram?|vencem?)\b.{0,70}(?:https?:|www\.|\.(?:com|xyz|top|vip|br)\b)/,
  ],
};
