import type { HeuristicRule } from './index.js';

export const pixWrongRecipient: HeuristicRule = {
  code: 'pix_wrong_recipient',
  category: 'payment',
  severity: 'high',
  weight: 50,
  title: 'Pedido para devolver Pix em outra chave',
  explanation: 'Confira o extrato no aplicativo do banco. Não faça um novo Pix para a chave indicada na mensagem.',
  patterns: [
    /\bpix\b.{0,85}(?<!nao |nunca )\b(devolv[ae]|devolver|devolucao|reembolse|manda de volta)\b.{0,55}\b(outra (chave|conta)|chave diferente|conta diferente|chave da minha|chave do meu)\b/,
    /\bpix\b.{0,30}\b(errad[oa]|por engano)\b.{0,65}(?<!nao |nunca )\b(devolv[ae]|devolver|manda de volta)\b.{0,45}\b(nessa|nesta|essa|esta|seguinte) chave\b/,
  ],
};
