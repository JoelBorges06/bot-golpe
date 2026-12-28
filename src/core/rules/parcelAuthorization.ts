import type { HeuristicRule } from './index.js';

export const parcelAuthorization: HeuristicRule = {
  code: 'parcel_authorization',
  category: 'delivery',
  severity: 'high',
  weight: 46,
  title: 'Pedido de autorização para liberar encomenda',
  explanation: 'Confira o rastreio no aplicativo da transportadora. Evite confirmar a entrega por um link enviado por mensagem.',
  patterns: [
    /\b(sedex|correios|encomenda|pacote|pedido)\b.{0,95}\b(autorize aqui|confirme (a |sua )?liberacao|liberacao alfandegaria|foi taxad[oa]|foi tributad[oa])\b.{0,60}\b(acesse|clique|https?|aguardando confirmacao)\b/,
  ],
};
