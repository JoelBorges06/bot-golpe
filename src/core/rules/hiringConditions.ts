import type { HeuristicRule } from './index.js';

export const hiringConditions: HeuristicRule = {
  code: 'hiring_conditions',
  category: 'social_engineering',
  severity: 'medium',
  weight: 27,
  title: 'Condições suspeitas para conseguir uma vaga',
  explanation: 'Confirme a vaga com a empresa por um canal que você encontrou por conta própria antes de pagar por cursos, exames ou enviar documentos.',
  patterns: [
    /^(?=.*\b(?:vaga|trabalho|trabalhe|emprego|renda)\b)(?=.*(?<!nao |nunca )\b(?:compre|adquira|pague)\b.{0,20}\b(?:material|kit|uniforme|curso|apostila)\b)/,
    /\b(contratacao|admissao|registro em carteira|processo seletivo)\b.{0,95}(?<!nao |nao e |nao sera )\b(necessario|obrigatorio|urgente|exigimos|solicitamos)\b.{0,60}\bcurso\b/,
    /\b(pagamento|pague|pix|deposito|taxa)\b.{0,38}\bexame admissional\b.{0,65}\b(reembols\w+|primeiro salario|devolv\w+)\b/,
    /\b(processo admissional|contratacao)\b.{0,50}\b(acesse|clique)\b.{0,30}\blink (abaixo|a seguir)\b/,
  ],
};
