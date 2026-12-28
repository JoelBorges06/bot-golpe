import type { HeuristicRule } from './index.js';

export const parcelAuthorization: HeuristicRule = {
  code: 'parcel_authorization',
  category: 'delivery',
  severity: 'high',
  weight: 46,
  title: 'Pedido de autorização para liberar encomenda',
  explanation: 'Confira o rastreio no aplicativo da transportadora. Evite confirmar a entrega por um link enviado por mensagem.',
  patterns: [
    /\b(?:encomenda|pacote|pedido|entrega)\b.{0,70}\bendereco (?:incompleto|incorreto|invalido)\b.{0,65}(?<!nao |nunca )\b(?:confirme|corrija|atualize)\b.{0,55}(?:https?:\/\/|link\b|\d+ ?(?:horas?|h)\b)/,
    /\b(sedex|correios|encomenda|pacote|pedido)\b.{0,95}\b(autorize aqui|confirme (a |sua )?liberacao|liberacao alfandegaria|foi taxad[oa]|foi tributad[oa])\b.{0,60}\b(acesse|clique|https?|aguardando confirmacao)\b/,
  ],
};
