import type { HeuristicRule } from './index.js';

export const unverifiedReleaseLink: HeuristicRule = {
  code: 'unverified_release_link',
  category: 'social_engineering',
  severity: 'medium',
  weight: 24,
  title: 'Pedido para salvar contato e acessar link de liberação',
  explanation: 'Salvar um número não comprova quem enviou a mensagem. Confira o pedido no aplicativo da loja.',
  patterns: [
    /\b(salve|adicione|cadastre)\b.{0,25}\b(contato|numero)\b.{0,55}\blink\b.{0,55}\b(liberacao|pagamento|saque)\b/,
  ],
};
