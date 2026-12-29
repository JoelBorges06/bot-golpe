import type { HeuristicRule } from './index.js';

export const debtIntimidation: HeuristicRule = {
  code: 'debt_intimidation',
  category: 'social_engineering',
  severity: 'high',
  weight: 46,
  title: 'Cobrança com ameaça',
  explanation: 'Ninguém pode cobrar com ameaça. Não pague com medo: fale com o seu parente e, se houver perigo, ligue 190.',
  patterns: [
    /^(?=.*\b(?:deve|devendo|divida|nao pagou|nao quitar|nao pagar|me pague)\b)(?=.*\b(?:vou ai|vamos ai|vou na sua casa|sei onde (?:voce )?mora|vai se arrepender|vai ser pior|sua familia (?:vai )?pag\w+|mandar (?:os |uns )?(?:rapazes|homens))\b)/,
  ],
};
