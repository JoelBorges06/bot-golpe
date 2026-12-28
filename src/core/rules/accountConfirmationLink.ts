import type { HeuristicRule } from './index.js';

export const accountConfirmationLink: HeuristicRule = {
  code: 'account_confirmation_link',
  category: 'link',
  severity: 'medium',
  weight: 28,
  title: 'Link para confirmar a conta',
  explanation: 'Abra o aplicativo diretamente e confira se existe um pedido de confirmação. Não digite senhas na página enviada.',
  patterns: [
    /(?<!nao |nunca |jamais )\b(?:confirme|valide|verifique|reative) (?:a |sua |a sua )?(?:conta|identidade|pagina|perfil)\b.{0,28}(?:https?:\/\/|www\.|no link (?:abaixo|a seguir))/,
  ],
};
