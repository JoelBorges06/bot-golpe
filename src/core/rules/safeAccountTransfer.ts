import type { HeuristicRule } from './index.js';

export const safeAccountTransfer: HeuristicRule = {
  code: 'safe_account_transfer',
  category: 'impersonation',
  severity: 'high',
  weight: 52,
  title: 'Transferência para uma suposta conta segura',
  explanation: 'Desconfie de quem pede para mover seu dinheiro para protegê-lo. Encerre o contato e procure o banco pelo aplicativo oficial.',
  patterns: [
    /\b(?:transfira|transferir|deposite|mande|envie)\b.{0,40}\bconta (?:do governo|da policia|da justica|do banco central|judicial|de seguranca)\b/,
    /(?<!nao |nunca )\b(transfira|transferir|mande|envie|faca (um )?pix|movimente)\b.{0,70}\b(conta (segura|protegida|de seguranca|de protecao)|chave de seguranca do banco)\b/,
    /\b(pix|transferencia)\b.{0,25}\b(de teste|de seguranca|de validacao)\b.{0,60}\b(cancelar|estornar|bloquear|fraude|invasao)\b/,
  ],
};
