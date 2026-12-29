import type { HeuristicRule } from './index.js';

export const familyEmergencyMoney: HeuristicRule = {
  code: 'family_emergency_money',
  category: 'social_engineering',
  severity: 'high',
  weight: 46,
  title: 'Emergência de saúde ou acidente com pedido de dinheiro',
  explanation: 'Golpistas inventam acidentes, internações e prisões para causar desespero. Desligue e ligue para a pessoa ou para o hospital por um número conhecido.',
  patterns: [
    /^(?=.*\b(?:acidente|hospital|uti|cirurgia|internad[oa]|operad[oa]|operar|delegacia|fianca|medicacao|remedio|exame|tratamento|batida|bateu o carro)\b)(?=.*(?:\b(?:(?:faca|fazer|manda|mande|envie|aceita|por|via|no|um) (?:o |um )?pix|pix d[oa]|transferir|transfira|deposit(?:e|ar)|(?:exige|pede|precisa de) (?:um )?deposito|fianca de|acordo em dinheiro|me empresta|emprestar|precis\w+ (?:pagar|do valor|do dinheiro))\b|\bvalor: r\$))/,
  ],
};
