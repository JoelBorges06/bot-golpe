import type { HeuristicRule } from './index.js';

export const cryptoPaymentRequest: HeuristicRule = {
  code: 'crypto_payment_request',
  category: 'payment',
  severity: 'medium',
  weight: 30,
  title: 'Pedido de transferência em criptomoeda',
  explanation: 'Desconfie de quem exige moedas digitais. Confirme a identidade de quem fez o pedido antes de enviar qualquer valor.',
  patterns: [
    /(?<!nao |nunca |jamais |evite )\b(?:transfira|transferir|envie|enviar|mande|deposite|pague)\b.{0,55}\b(?:minha|nossa|meu|nosso) (?:carteira|endereco) (?:de |em )?(?:bitcoin[s]?|btc|usdt|criptomoedas?)\b/,
    /(?<!nao |nunca |jamais )\b(?:envie|transfira|pague|deposite)\b.{0,38}\b(?:bitcoins?|btc|usdt)\b.{0,30}\b(?:carteira|endereco) (?:abaixo|a seguir|indicado)\b/,
  ],
};
