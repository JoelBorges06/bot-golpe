import type { HeuristicRule } from './index.js';

export const legalAttachment: HeuristicRule = {
  code: 'legal_attachment',
  category: 'impersonation',
  severity: 'medium',
  weight: 32,
  title: 'Aviso de processo com pedido para abrir arquivo',
  explanation: 'Não abra o arquivo. Consulte o processo no site do tribunal ou fale com um advogado de confiança.',
  patterns: [
    /\b(?:intimacao|mandado|notificacao (?:judicial|extrajudicial)|processo (?:judicial )?em seu nome)\b.{0,120}\b(?:abra|baixe|clique)\b.{0,25}\b(?:arquivo|anexo|documento|link|aqui)\b/,
  ],
};
