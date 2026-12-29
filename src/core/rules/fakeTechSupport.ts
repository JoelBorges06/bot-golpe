import type { HeuristicRule } from './index.js';

export const fakeTechSupport: HeuristicRule = {
  code: 'fake_tech_support',
  category: 'impersonation',
  severity: 'high',
  weight: 46,
  title: 'Falso aviso de vírus com pedido de contato',
  explanation: 'Avisos de vírus que pedem uma ligação costumam ser golpe. Não ligue e não dê acesso ao aparelho.',
  patterns: [
    /\b(?:computador|celular|aparelho|dispositivo|sistema)\b.{0,50}\b(?:virus|infectad[oa]|hackead[oa]|invadid[oa])\b.{0,80}\b(?:ligue|ligar|entre em contato|0800|clique|baixe)\b/,
    /\bvirus\b.{0,30}\b(?:computador|celular|aparelho|dispositivo)\b.{0,60}\b(?:ligue|ligar|entre em contato|0800|clique|baixe)\b/,
  ],
};
