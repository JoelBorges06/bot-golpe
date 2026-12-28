import type { HeuristicRule } from './index.js';

export const legalAdvanceFee: HeuristicRule = {
  code: 'legal_advance_fee',
  category: 'impersonation',
  severity: 'high',
  weight: 48,
  title: 'Cobrança antecipada para receber dinheiro da Justiça',
  explanation: 'Confirme a cobrança com seu advogado pelo telefone que você já conhecia antes desta mensagem.',
  patterns: [
    /\b(ganhamos (a causa|o processo|a acao)|processo (foi )?ganho|precatorio|alvara judicial|indenizacao liberada)\b.{0,115}\b(pague|pagar|depositar|deposite|envie|faca)\b.{0,40}\b(pix|taxa|custas|imposto)\b/,
    /\b(pague|pagar|deposite|depositar)\b.{0,35}\b(taxa|custas|imposto)\b.{0,45}\b(liberar|receber|sacar)\b.{0,35}\b(precatorio|indenizacao|alvara|valor do processo)\b/,
  ],
};
