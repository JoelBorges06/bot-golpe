import type { HeuristicRule } from './index.js';

export const bankCallbackSms: HeuristicRule = {
  code: 'bank_callback_sms',
  category: 'impersonation',
  severity: 'high',
  weight: 50,
  title: 'Aviso de compra ou acesso com pedido para ligar',
  explanation: 'O telefone indicado na mensagem pode ser de uma falsa central. Confira pelo aplicativo do banco ou pelo número impresso no cartão.',
  patterns: [
    /\b(?:assinatura|renovacao|cobranca|debito)\b.{0,60}\b(?:renovad[oa]|aprovad[oa]|efetuad[oa]|realizad[oa]|confirmad[oa])\b.{0,70}\b(?:cancelar|contestar|estornar|nao reconhec\w+)\b.{0,25}\b(?:ligue|telefone|chame|contate)\b.{0,20}\d/,
    /\b(?:pedido|compra)\b.{0,140}\bnao reconhec[ae]\b.{0,30}\b(?:ligue|telefone|contate|entre em contato|fale conosco|fale com|chame)\b.{0,55}(?:\b0800|(?:\d[\s().-]{0,3}){7}\d)/,
    /\b(comp ?ra|transacao|pix|pagamento|acesso|transferencia|t[o0]ken|dispositivo|conta (foi )?acessada)\b.{0,140}\b(nao (reconhec[ae]|foi voce|autorizou)|desconhec[ae]|para (cancelar|contestar))\b(?: (?:ess[ae]|est[ae]|[oa]) (?:operacao|compra|movimentacao|transacao|pagamento|acesso|pix))?[?!.,:;\s-]{0,12}(ligue|telefone|contate|entre em contato)\b.{0,55}(?:\b0800|(?:\d[\s().-]{0,3}){7}\d|\*{4,})/,
    /\b(compra|transacao|pix|pagamento|acesso|transferencia) (aprovad[oa]|autorizad[oa]|em analise|em processamento)\b.{0,100}\b(ligue|conteste|cancele|contate|central)\b.{0,25}\b0800[ .-]?\d/,
  ],
};
