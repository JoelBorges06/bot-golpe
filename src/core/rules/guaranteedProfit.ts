import type { HeuristicRule } from './index.js';

export const guaranteedProfit: HeuristicRule = {
  code: 'guaranteed_profit',
  category: 'prize',
  severity: 'high',
  weight: 46,
  title: 'Promessa de lucro garantido ou dinheiro multiplicado',
  explanation: 'Nenhum investimento sério garante lucro rápido. Não envie dinheiro para participar.',
  patterns: [
    /(?<!nao existe |nao ha |desconfie de |cuidado com |promessas? de )\b(?:lucro|retorno|rendimento|ganho|renda extra)s? (?:100% )?garantid[oa]s?\b/,
    /\b(?:dobr(?:e|o|amos)|multipli(?:que|co|camos)|triplic\w+) (?:o )?(?:seu|teu) (?:dinheiro|pix|investimento)\b/,
    /\b(?:invista|mande|deposite|envie|aplique)\b.{0,15}\d[\d.,]*.{0,25}\b(?:receba|receber|ganhe|retire|volta)\b.{0,12}\d/,
  ],
};
