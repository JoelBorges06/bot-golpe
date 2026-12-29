import type { HeuristicRule } from './index.js';

export const identityPhotoRequest: HeuristicRule = {
  code: 'identity_photo_request',
  category: 'credentials',
  severity: 'medium',
  weight: 34,
  title: 'Pedido de selfie ou foto de documento',
  explanation: 'Com sua foto e seu documento, um golpista pode fazer empréstimos em seu nome. Não envie. Procure o órgão ou o banco por conta própria.',
  patterns: [
    /(?<!nao |nunca |jamais )\b(?:preciso|precisamos|envie|mande|manda)\b.{0,12}\bfotos?\b.{0,30}\b(?:rg|cnh|identidade|cpf)\b/,
    /(?<!nao |nunca |jamais )\b(?:envie|mande|me mande uma|manda|tire|tira|encaminhe|preciso|precisamos)\b.{0,35}\b(?:selfie|foto (?:do|da|de|do seu|da sua) (?:rosto|rg|cnh|identidade|documento|cpf)|foto (?:sua )?segurando)\b/,
  ],
};
