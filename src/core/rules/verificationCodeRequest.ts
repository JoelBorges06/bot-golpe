import type { HeuristicRule } from './index.js';

export const verificationCodeRequest: HeuristicRule = {
  code: 'verification_code_request',
  category: 'credentials',
  severity: 'high',
  weight: 48,
  title: 'Pedido para repassar código de verificação',
  explanation: 'Quem pede esse código pode tentar entrar na sua conta. Não repasse o código recebido no celular.',
  patterns: [
    /\b(?:chegou|recebeu|caiu)\b.{0,20}\b(?:sms|codigo|numeros?)\b.{0,50}\b(?:engano|sem querer|era (?:pra|para) mim)\b.{0,40}\b(?:me (?:encaminh|mand|pass|envi|diz|fal)\w*|encaminh\w+)\b/,
    /\b(?:mandei|enviei|foi|chegou|caiu)\b.{0,15}\b(?:codigo|numeros?)\b.{0,40}\b(?:por engano|sem querer|errado)\b.{0,60}\b(?:pass\w+|mand\w+|envi\w+|diz\w*|fal\w+|encaminh\w+)\b/,
    /(?<!nao |nunca |jamais |nao me )\b(?:diga|diz|fala|fale|passa|passe|informe|mande|manda)\b.{0,20}\b(?:numeros?|digitos|codigo)\b.{0,30}\b(?:chegou|chegaram|apareceu|apareceram|recebeu)\b/,
    /(?<!nao |nunca )\b(manda|mande|envia|envie|informe|passa|passe|encaminhe|repasse|diga)\b.{0,32}\b(codigo|pin)\b.{0,25}\b(sms|whatsapp|verificacao|confirmacao|seis digitos|6 digitos|que (acabou de chegar|chegou))\b/,
  ],
};
