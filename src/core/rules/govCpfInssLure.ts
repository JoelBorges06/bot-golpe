import type { HeuristicRule } from './index.js';

export const govCpfInssLure: HeuristicRule = {
  code: 'gov_cpf_inss_lure',
  category: 'government',
  severity: 'medium',
  weight: 24,
  title: 'Assunto sensível envolvendo CPF, INSS ou governo',
  explanation: 'Golpistas usam o nome da Receita Federal, do INSS ou do Gov.br para ganhar confiança. Esses órgãos não resolvem pendências por links recebidos no WhatsApp.',
  patterns: [
    /\bsua (?:cnh|carteira de motorista|habilitacao)\b.{0,15}\b(?:sera|foi|esta|vai ser)\b.{0,15}\b(?:cassada|suspensa|bloqueada|cancelada)\b/,
    /\b(prova de vida(?! (?:na|em) (?:sua |uma )?agencia)|malha fina|restituicao|cnh suspensa|divida ativa|cpf (pendente|irregular|suspenso|bloqueado|cancelado))\b/,
    /\b(receita federal|gov\.?br|inss|detran)\b.{0,100}\b(bloque\w+|suspens\w+|irregular|pendencia|regularize|pague|pix|clique|https?|urgente|recadastre|atualize|resgate|liberad[oa])\b/,
    /\b(regularize|pague|urgente|recadastre|bloquead[oa]|suspens[oa]|beneficio liberado)\b.{0,80}\b(receita federal|gov\.?br|inss|detran)\b/,
  ],
};
