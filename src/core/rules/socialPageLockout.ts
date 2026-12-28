import type { HeuristicRule } from './index.js';

export const socialPageLockout: HeuristicRule = {
  code: 'social_page_lockout',
  category: 'impersonation',
  severity: 'medium',
  weight: 33,
  title: 'Ameaça de excluir ou bloquear uma página',
  explanation: 'Confira as notificações diretamente na rede social. Não use links recebidos para contestar o bloqueio.',
  patterns: [
    /\b(?:pagina|facebook|instagram|perfil|conta de anuncios)\b.{0,105}\b(?:bloquead|excluid|desativad|suspens)[oa]s? permanentemente\b.{0,38}\b(?:\d+ (?:horas?|dias?)|sem aviso)\b/,
    /\b(?:evitar que|confirme|recorra|conclua|preencha)\b.{0,55}\b(?:pagina|perfil|conta)\b.{0,44}\b(?:permanentemente (?:excluid|desativad|bloquead)[oa]s?|(?:desativad|bloquead|excluid)[oa]s? permanentemente)\b/,
  ],
};
