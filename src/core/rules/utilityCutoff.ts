import type { HeuristicRule } from './index.js';

export const utilityCutoff: HeuristicRule = {
  code: 'utility_cutoff',
  category: 'urgency',
  severity: 'medium',
  weight: 32,
  title: 'Ameaça de corte de água, luz ou internet',
  explanation: 'Confira a conta no aplicativo da empresa ou na fatura em papel. Não use o código ou o Pix enviado na mensagem.',
  patterns: [
    /\b(?:medidor|hidrometro|relogio de luz|ligacao de agua)\b.{0,40}\b(?:removid[oa]|retirad[oa]|recolhid[oa]|desligad[oa]|lacrad[oa])\b.{0,90}\b(?:negocie|pague|quite|regularize|whatsapp|pix|cobranca)\b/,
    /\b(?:tv|internet|telefone|linha|assinatura|sinal)\b.{0,25}\b(?:sera|vai ser)\b.{0,12}\b(?:cortad[oa]|desligad[oa]|bloquead[oa]|suspens[oa])\b.{0,60}\b(?:atualize|confirme|informe)\b.{0,15}\b(?:cartao|dados|pagamento)\b/,
    /^(?=.*\b(?:agua|luz|energia|internet|gas)\b)(?=.*\b(?:cortad[oa]|corte|desligad[oa]|desligamento|interromp\w+|interrupcao|suspens\w+)\b)(?=.*(?<!nao )\b(?:pague|pagar|pagamento|quite|regularize)\b)(?=.*\b(?:hoje|agora|amanha|em \d+ ?(?:h|horas?|minutos)|imediat\w+|ultimo)\b)/,
  ],
};
