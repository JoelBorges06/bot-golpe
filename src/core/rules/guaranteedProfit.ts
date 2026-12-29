import type { HeuristicRule } from './index.js';

export const guaranteedProfit: HeuristicRule = {
  code: 'guaranteed_profit',
  category: 'prize',
  severity: 'high',
  weight: 46,
  title: 'Promessa de lucro garantido ou dinheiro multiplicado',
  explanation: 'Nenhum investimento sério garante lucro rápido. Não envie dinheiro para participar.',
  patterns: [
    /\b(?:investi|coloquei|apliquei|depositei|mandei)\b.{0,15}\b(?:\d[\d.,]*|mil|cem|duzentos|quinhentos)\b.{0,30}\b(?:(?:virou|viraram|voltou|ja saquei)\b.{0,12}(?:\d|r\$)|recebi (?:r\$ ?)?\d+ ?mil\b)/,
    /\b(?:acoes|sinais|moedas?|cripto\w*|investimentos?|carteira)\b.{0,30}\b(?:sobem|subir|valorizam|rendem|disparam)\b.{0,12}\d+ ?%/,
    /\b(?:rend\w+|lucr\w+|ganh\w+|retorno)\b.{0,15}\d+(?:[.,]\d+)? ?% (?:ao|por|a cada) (?:dia|semana)\b/,
    /\b(?:devolvo|retorno|volta|receb[ea]|ganh[ea])\b.{0,12}\bo (?:dobro|triplo)\b/,
    /\b(?:entre|comece|comecar) com\b.{0,6}\d[\d.,]*.{0,25}\b(?:receba|ganhe|retire|lucre)\b.{0,12}\d/,
    /(?<!nao existe |nao ha |desconfie de |cuidado com |promessas? de )\b(?:lucro|retorno|rendimento|ganho|renda extra)s? (?:100% )?garantid[oa]s?\b/,
    /\b(?:dobr(?:e|o|amos)|multipli(?:que|co|camos)|triplic\w+) (?:o )?(?:seu|teu) (?:dinheiro|pix|investimento)\b/,
    /\b(?:invista|mande|deposite|envie|aplique)\b.{0,15}\d[\d.,]*.{0,25}\b(?:receba|receber|ganhe|retire|volta)\b.{0,12}\d/,
  ],
};
