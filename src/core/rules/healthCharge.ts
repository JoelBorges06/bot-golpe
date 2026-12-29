import type { HeuristicRule } from './index.js';

export const healthCharge: HeuristicRule = {
  code: 'health_charge',
  category: 'payment',
  severity: 'high',
  weight: 46,
  title: 'Cobrança por atendimento do SUS',
  explanation: 'O SUS é gratuito e não cobra por consulta, exame ou cirurgia. Não pague e confirme no posto de saúde.',
  patterns: [
    /^(?=.*\b(?:sus|posto de saude|ubs)\b)(?=.*(?<!nao |nunca |sem )\b(?:pague|precisa pagar|pix|contribuicao de|taxa de|deposit\w+|transfira)\b)(?=.*\b(?:cirurgia|consulta|exame|vaga|fila|atendimento|vacina|remedio|cadastro)\b)/,
  ],
};
