import type { HeuristicRule } from './index.js';

export const kidnapThreat: HeuristicRule = {
  code: 'kidnap_threat',
  category: 'social_engineering',
  severity: 'high',
  weight: 60,
  title: 'Ameaça envolvendo alguém da família',
  explanation: 'O falso sequestro é um golpe comum. Não pague. Ligue para o seu familiar por outro telefone e chame a polícia pelo 190.',
  patterns: [
    /\b(?:estamos|estou|temos|peguei|pegamos)\b.{0,10}\b(?:seu|sua) (?:filh[oa]|net[oa]|espos[oa]|marido|mae|pai|irma|irmao|sobrinh[oa])\b.{0,80}\b(?:morre|morrer|matar|machuca\w*)\b/,
    /^(?=.*\b(?:estamos|estou|esta|temos) (?:com|comigo|conosco)?\b)(?=.*\b(?:seu|sua) (?:filh[oa]|net[oa]|espos[oa]|marido|mae|pai|irma|irmao|sobrinh[oa])\b)(?=.*\b(?:(?:nao|nem|sem) (?:chame|chama|avise|envolva|chamar|avisar)(?: a)? policia|(?:nao|nunca mais) (?:vai )?(?:ve|ver) (?:mais )?(?:el[ea]|seu|sua)|quiser ver el[ea]|resgate)\b)/,
  ],
};
