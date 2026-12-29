import type { HeuristicRule } from './index.js';

export const verificationCodeRequest: HeuristicRule = {
  code: 'verification_code_request',
  category: 'credentials',
  severity: 'high',
  weight: 48,
  title: 'Pedido para repassar código de verificação',
  explanation: 'Quem pede esse código pode tentar entrar na sua conta. Não repasse o código recebido no celular.',
  patterns: [
    /(?<!nao |nunca |jamais |nao me )\b(?:diga|diz|fala|fale|passa|passe|informe|mande|manda)\b.{0,20}\b(?:numeros?|digitos|codigo)\b.{0,30}\b(?:chegou|chegaram|apareceu|apareceram|recebeu)\b/,
    /(?<!nao |nunca )\b(manda|mande|envia|envie|informe|passa|passe|encaminhe|repasse|diga)\b.{0,32}\b(codigo|pin)\b.{0,25}\b(sms|whatsapp|verificacao|confirmacao|seis digitos|6 digitos|que (acabou de chegar|chegou))\b/,
  ],
};
