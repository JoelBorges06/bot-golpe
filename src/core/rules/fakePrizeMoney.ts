import type { HeuristicRule } from './index.js';

export const fakePrizeMoney: HeuristicRule = {
  code: 'fake_prize_money',
  category: 'prize',
  severity: 'high',
  weight: 30,
  title: 'Promessa de dinheiro fácil, prêmio ou saque liberado',
  explanation: 'Promessas de prêmios, indenizações, dinheiro esquecido ou lucro garantido costumam ser isca para roubar dados ou cobrar taxas falsas.',
  patterns: [
    /\b(?:foi|sido) (?:sortead[oa]|premiad[oa])\b/,
    /\bemprestimo\b.{0,60}\bsem (?:consulta|comprovar)\b/,
    /\b(voce\s+(foi\s+selecionad[oa]|ganhou|tem\s+direito|foi\s+contemplad[oa])|parabens\s+voce|resgate\s+(seu|o)\s+(premio|valor|dinheiro|bonus|saque))\b/,
    /\b(dinheiro\s+esquecido|valores?\s+a\s+receber|indenizacao\s+(liberada|disponivel)|saque\s+liberado|fgts\s+liberado|emprestimo\s+aprovado\s+sem\s+consulta|renda\s+extra\s+facil|ganhe\s+r\$\s*\d+)\b/,
  ],
};
