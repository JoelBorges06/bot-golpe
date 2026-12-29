import type { HeuristicRule } from './index.js';

export const loanReturn: HeuristicRule = {
  code: 'loan_return',
  category: 'payment',
  severity: 'high',
  weight: 46,
  title: 'Empréstimo que você não pediu com pedido de devolução',
  explanation: 'Não devolva por Pix nem envie documentos. Fale com o seu banco ou com o INSS pelo 135 para contestar o empréstimo.',
  patterns: [
    /\b(?:emprestimo|consignado)\b.{0,110}(?<!nao |nunca )\b(?:devolva|devolver|faca a devolucao|estorne)\b/,
    /\b(?:emprestimo|consignado)\b.{0,50}\b(?:no seu|em seu|na sua) (?:beneficio|nome|conta|aposentadoria)\b.{0,40}\bpara cancelar\b/,
  ],
};
