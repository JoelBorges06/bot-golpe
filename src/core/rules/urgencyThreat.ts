import type { HeuristicRule } from './index.js';

export const urgencyThreat: HeuristicRule = {
  code: 'urgency_threat',
  category: 'urgency',
  severity: 'high',
  weight: 28,
  title: 'Pressão e ameaça de bloqueio',
  explanation: 'A mensagem tenta causar medo ou pressa para fazer você agir sem pensar.',
  patterns: [
    /\b(?:para|pra) nao ser pres[oa]\b/,
    /\b(?:cpf|nome|voce)\b.{0,30}\b(?:investigad[oa]|intimad[oa]|indiciad[oa])\b/,
    /\b(bloquead[oa]|suspens[oa]|cancelad[oa]|inativad[oa]|irregular)\b.{0,35}\b(cpf|conta|cartao|beneficio|acesso|chave|pix|numero)\b/,
    /\b(cpf|conta|cartao|beneficio|acesso|chave|pix|cnh)\b.{0,35}\b(sera|vai ser|sera|esta|foi|ficara)\b.{0,25}\b(bloquead[oa]|suspens[oa]|cancelad[oa]|inativad[oa]|negativad[oa]|irregular)\b/,
    /\b(ultimo\s+aviso|ultimo\s+prazo|prazo\s+final|acao\s+imediata|evite\s+o?\s*bloqueio|evitar\s+bloqueio|penhora|processo\s+judicial|mandado|negativacao\s+imediata|multa\s+diaria)\b/,
  ],
};
