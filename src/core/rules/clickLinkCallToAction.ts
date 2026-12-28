import type { HeuristicRule } from './index.js';

export const clickLinkCallToAction: HeuristicRule = {
  code: 'click_link_call_to_action',
  category: 'link',
  severity: 'medium',
  weight: 16,
  title: 'Convite para clicar em link ou regularizar fora do app oficial',
  explanation: 'É mais seguro nunca clicar em links recebidos por mensagem inesperada. Abra o aplicativo oficial diretamente no seu celular.',
  patterns: [
    /\b(clique\s+(aqui|no\s+link|abaixo)|acesse\s+(o\s+link|aqui|agora|ja)|confira\s+no\s+link|atualize\s+seus\s+dados|recadastre|regularize\s+(agora|ja|aqui))\b/,
  ],
};
