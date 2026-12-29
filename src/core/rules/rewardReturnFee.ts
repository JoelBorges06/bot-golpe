import type { HeuristicRule } from './index.js';

export const rewardReturnFee: HeuristicRule = {
  code: 'found_item_fee',
  category: 'payment',
  severity: 'medium',
  weight: 30,
  title: 'Dinheiro antes de devolver o que foi achado',
  explanation: 'Quem achou de verdade não precisa receber antes. Peça uma foto nova e combine a entrega em lugar público, com companhia.',
  patterns: [
    /^(?=.*\b(?:achei|encontrei|achamos|encontramos)\b.{0,20}\b(?:seus?|suas?|d[oa] senhora?)\b)(?=.*\b(?:pix|gasolina|recompensa|adiantad\w+|antes|primeiro)\b)(?=.*\b(?:pix|reais|dinheiro|pague|paga|deposit\w+)\b)/,
  ],
};
