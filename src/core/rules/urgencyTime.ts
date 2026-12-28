import type { HeuristicRule } from './index.js';

export const urgencyTime: HeuristicRule = {
  code: 'urgency_time',
  category: 'urgency',
  severity: 'medium',
  weight: 18,
  title: 'Prazo muito curto para resolver',
  explanation: 'Golpistas costumam dizer que você tem poucas horas ou até hoje para não dar tempo de confirmar com a família ou o banco.',
  patterns: [
    /\b(ate\s+hoje|hoje\s+mesmo|agora\s+mesmo|imediatamente|urgente|em\s+\d+\s*(hora|horas|minuto|minutos)|24\s*h|24\s*horas|12\s*horas|antes\s+das\s+\d{1,2}h|no\s+prazo\s+de\s+24)\b/,
  ],
};
