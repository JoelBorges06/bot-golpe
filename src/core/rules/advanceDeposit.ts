import type { HeuristicRule } from './index.js';

export const advanceDeposit: HeuristicRule = {
  code: 'advance_deposit',
  category: 'payment',
  severity: 'medium',
  weight: 30,
  title: 'Pedido de sinal ou depósito antecipado',
  explanation: 'Não pague antes de ver o imóvel ou o produto pessoalmente e confirmar quem é o dono.',
  patterns: [
    /(?<!nao |nunca )\bdeposit[ae]\b.{0,20}\d.{0,20}\b(?:pra|para) (?:segurar|reservar|garantir)\b/,
    /^(?=.*\b(?:vendo|carro|moto|veiculo|aluguel|alugo|alug\w+|apartamento|casa|reservar?|segurar?|imovel|consorcio|carta (?:de credito|contemplada))\b)(?=.*(?<!nao |nunca )\b(?:faz|faca|fazer|deposite|depositar|pague|pagar|mande|mandar|envie|transfira)\b.{0,20}(?:\b(?:sinal|caucao|entrada|antecipad\w+|adiantad\w+|metade)\b|\b\d+ ?%))/,
  ],
};
