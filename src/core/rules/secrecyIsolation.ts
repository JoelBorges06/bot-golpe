import type { HeuristicRule } from './index.js';

export const secrecyIsolation: HeuristicRule = {
  code: 'secrecy_isolation',
  category: 'social_engineering',
  severity: 'high',
  weight: 26,
  title: 'Pedido para manter segredo ou não contar a ninguém',
  explanation: 'Quando alguém pede para você não desligar, não contar para a família ou resolver sozinho, é um forte sinal de golpe.',
  patterns: [
    /\b(nao\s+conta\s+(?:pra|para|nada)|nao\s+(conte|fale|avise|comente|desligue)|mantenha\s+sigilo|em\s+sigilo|nao\s+diga\s+a\s+ninguem|apenas\s+entre\s+nos|resolva\s+agora\s+sem\s+falar)\b/,
  ],
};
