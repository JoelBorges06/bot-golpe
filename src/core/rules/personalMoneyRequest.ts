import type { HeuristicRule } from './index.js';

export const personalMoneyRequest: HeuristicRule = {
  code: 'personal_money_request',
  category: 'social_engineering',
  severity: 'medium',
  weight: 30,
  title: 'Pedido de dinheiro por mensagem',
  explanation: 'Pode ser alguém fingindo ser um conhecido. Ligue para a pessoa no número que você já tinha antes de enviar dinheiro.',
  patterns: [
    /\bme empresta\b.{0,12}\d.{0,80}\b(?:aplicativo|app|banco|limite|cartao)\b.{0,40}\b(?:fora do ar|bloquead[oa]|erro|nao (?:abre|funciona|passa)|sem limite)\b/,
    /\bmeu (?:pix|app|aplicativo|banco)\b.{0,20}\b(?:fora do ar|bloquead[oa]|travad[oa]|travou|nao (?:esta |ta )?(?:funciona\w*|indo|entra))\b.{0,80}\b(?:faz|faca|paga|pague|manda|mande|consegue|empresta)\b/,
    /\b(?:bati|batemos|quebrei|perdi|devo)\b.{0,40}\be preciso de\b.{0,8}\d/,
    /(?<!nao |nunca )\bme (?:manda|mande|faz|faca|envia|envie|transfere|transfira|deposita|deposite)\b.{0,15}\b\d{2,}\b.{0,20}\b(?:pix|conta|chave)\b/,
    /(?<!nao |nunca )\bme fa(?:z|zer|ca) um pix\b/,
    /\b(?:me )?(?:empreste|empresta|emprestar|arrumar|arranjar|adiantar|ajudar com|ajude com|ajuda com)\b.{0,25}(?:r\$ ?\d|\b\d[\d.,]* ?(?:reais|mil|conto)\b)/,
    /\b(?:consegue|pode|poderia|tem como|da pra|da para)\b.{0,20}\b(?:pagar|fazer|transferir|depositar)\b.{0,25}\b(?:pra|para) mim\b/,
    /\b(?:te|lhe) (?:pago|devolvo)\b.{0,25}\b(?:amanha|segunda|terca|quarta|quinta|sexta|semana|mes|sem falta)\b/,
    /\b(?:amanha|segunda|sexta|depois)(?: eu)? (?:te|lhe) (?:pago|devolvo)\b/,
    /\b(?:pode|poderia|consegue|preciso que)\b.{0,20}\b(?:mandar|mande|enviar|envie|ajudar|ajude)\b.{0,20}\b(?:dinheiro|valor)\b/,
    /\bprecis(?:o|ando) de (?:um favor|uma ajuda|ajuda)\b.{0,70}\b(?:pagar|pagamento|transferir|pix|dinheiro)\b/,
  ],
};
