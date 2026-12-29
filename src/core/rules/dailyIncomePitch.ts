import type { HeuristicRule } from './index.js';

export const dailyIncomePitch: HeuristicRule = {
  code: 'daily_income_pitch',
  category: 'prize',
  severity: 'medium',
  weight: 27,
  title: 'Promessa de dinheiro por dia com pouco trabalho',
  explanation: 'Confira a vaga no site da empresa. Não deposite dinheiro para começar a trabalhar ou receber comissões.',
  patterns: [
    /^(?=.*\b(?:ganh\w+|receb\w+|lucr\w+|fatur\w+)\b.{0,20}\d[\d.,]*(?: ?reais)?(?: (?:a|ate|e) (?:r\$ ?)?\d[\d.,]*)?(?: ?reais)? (?:por|ao|todo) dia\b)(?=.*\b(?:em casa|curti\w+|videos?|telegram|pelo celular|online|sem experiencia)\b)/,
    /\b\d[\d.,]* ?reais (?:por|ao) dia\b.{0,30}\b(?:curtir|avaliar|assistir|seguir|clicar)\b/,
    /\b(?:ganhar?|ganhe|receber|lucrar)\b.{0,20}\b\d[\d.,]* ?reais (?:por|ao|a cada) dia\b.{0,40}\b(?:em casa|celular|online|internet)\b/,
    /\b(tarefas?|meio periodo|horas vagas|poucos minutos|renda extra|curtir videos|avaliar produtos)\b.{0,95}\b(ganhar|ganhe|receber|lucrar|renda extra)\b.{0,55}(?:r\$|reais\b).{0,35}\b(por dia|diari[oa]s?|diariamente)\b/,
    /\b(ganhe|lucre|voce pode ganhar)\b (?:pelo menos |mais de |ate )?(?:r\$ *)?[\d.*]+(?:,\d\d)? reais (?:por dia|diarios)\b/,
  ],
};
