import type { HeuristicRule } from './index.js';

export const askCredentialsOrCode: HeuristicRule = {
  code: 'ask_credentials_or_code',
  category: 'credentials',
  severity: 'high',
  weight: 40,
  title: 'Pedido de senha, código ou dados do cartão',
  explanation: 'Nenhuma empresa ou banco sério pede sua senha, código de 6 dígitos (SMS/WhatsApp), número completo do cartão ou CVV.',
  patterns: [
    /\b(?:e-?mail|conta|caixa de entrada|nuvem)\b.{0,60}\b(?:apagad[oa]|chei[oa]|encerrad[oa]|excluid[oa])\b.{0,80}\b(?:entre|acesse|confirme|digite|coloque)\b.{0,20}\bsenha\b/,
    /(?<!nao |nunca |jamais )\b(?:confirm\w+|inform\w+|diga|fale|passe|digite|mande|envie)\b.{0,20}\b(?:tres|3) (?:numeros|digitos|algarismos)\b.{0,20}\b(?:verso|atras|de tras|cartao)\b/,
    /(?<!nao |nunca |jamais |nem )\b(?:fale|fala|diga|diz|passe|digite|confirme|informe)\b.{0,25}\bsenha\b(?! d[oea] (?:wi-?fi|internet|portao|predio))/,
    /(?<!nao |nunca |jamais )\b(?:mostre|mostra|aponte|filme)\b.{0,12}\b(?:cartao(?! (?:do|de|da) (?:convenio|plano|sus|vacina\w*|loja|embarque))|senha|documento)\b/,
    /(?<!nao |nunca |jamais |sem )\b(?:informando|informar|preench\w+|cadastr\w+|confirmar)\b.{0,35}\b(?:numero do (?:seu )?cartao|cvv|senha do (?:banco|cartao))\b/,
    /(?<!nao |nunca |jamais |evite )\b(responda|responder|retorne)\b.{0,30}\b(e-mail|email|mensagem|whatsapp)\b.{0,20}\b(dados bancarios|senha|token|cvv)\b/,
    /\b(envie|mande|informe|digite|confirme|passe|forneca)\b.{0,35}\b(senha|codigo|token|cvv|cartao|cpf|dados\s+bancarios|agencia|conta\s+corrente|biometria)\b/,
    /\b(codigo\s+de\s+6\s+digitos|codigo\s+do\s+whatsapp|codigo\s+sms|codigo\s+de\s+verificacao|codigo\s+que\s+chegou|senha\s+do\s+cartao|senha\s+de\s+acesso|senha\s+eletronica|tres\s+digitos|foto\s+do\s+cartao|foto\s+do\s+rg)\b/,
  ],
};
