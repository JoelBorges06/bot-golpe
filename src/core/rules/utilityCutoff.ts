import type { HeuristicRule } from './index.js';

export const utilityCutoff: HeuristicRule = {
  code: 'utility_cutoff',
  category: 'urgency',
  severity: 'medium',
  weight: 32,
  title: 'Ameaça de corte de água, luz ou internet',
  explanation: 'Confira a conta no aplicativo da empresa ou na fatura em papel. Não use o código ou o Pix enviado na mensagem.',
  patterns: [
    /^(?=.*\b(?:agua|luz|energia|internet|gas)\b)(?=.*\b(?:cortad[oa]|corte|desligad[oa]|desligamento|interromp\w+|interrupcao|suspens\w+)\b)(?=.*(?<!nao )\b(?:pague|pagar|pagamento|quite|regularize)\b)(?=.*\b(?:hoje|agora|amanha|em \d+ ?(?:h|horas?|minutos)|imediat\w+|ultimo)\b)/,
  ],
};
