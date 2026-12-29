import type { HeuristicRule } from './index.js';

export const wrongNumberFriend: HeuristicRule = {
  code: 'wrong_number_friend',
  category: 'social_engineering',
  severity: 'medium',
  weight: 22,
  title: 'Número errado que puxa conversa',
  explanation: 'Alguns golpes começam com um engano e viram amizade, até surgir um pedido de dinheiro ou um investimento. Não passe dados pessoais.',
  patterns: [
    /\b(?:engano|numero errado|errei o numero)\b.{0,80}\b(?:voce e de onde|de onde voce|trabalho com|prazer em (?:te )?conhecer|podemos ser amigos|como (?:voce )?se chama)\b/,
  ],
};
