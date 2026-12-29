import type { HeuristicRule } from './index.js';

export const loanUpfrontFee: HeuristicRule = {
  code: 'loan_upfront_fee',
  category: 'payment',
  severity: 'high',
  weight: 45,
  title: 'Empréstimo que cobra antes de liberar',
  explanation: 'Banco sério não pede depósito, seguro ou taxa adiantada para liberar empréstimo. Não pague nada antes.',
  patterns: [
    /^(?!.*\bnao (?:e (?:necessario|preciso)|precisa|cobra\w*)\b)(?=.*\b(?:emprestimos?|consignado|credito)\b)(?=.*(?<!nao |nunca |sem )\b(?:deposit\w+|pag(?:a|ar|ue|ando)|transfer\w+|transfira|adiant\w+)\b.{0,25}\b(?:seguro|taxa|tarifa|cadastro|fiador|iof|primeira parcela)\b.{0,45}\b(?:antes|antecipad\w+|adiantad\w+|(?:pra|para) (?:liberar|receber|cair)|e (?:o dinheiro|receba))\b)/,
  ],
};
