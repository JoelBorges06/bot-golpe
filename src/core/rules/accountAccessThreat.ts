import type { HeuristicRule } from './index.js';

export const accountAccessThreat: HeuristicRule = {
  code: 'account_access_threat',
  category: 'urgency',
  severity: 'medium',
  weight: 26,
  title: 'Ameaça de perder a conta ou as mensagens',
  explanation: 'Não use o botão ou o link recebido. Abra o aplicativo ou o site que você já usa e veja se existe algum aviso lá.',
  patterns: [
    /(?<!nao |nunca )\b(?:verificar|verifique|validar|valide|confirme|confirmar|verificacao|validacao|atualize|atualizar)\b.{0,45}\b(?:conta|acesso|caixa|cartao|pagamento)\b.{0,70}\b(?:perder|apagad[ao]s?|desativad[ao]|encerrad[ao]|continuar recebendo)\b/,
    /\b(?:apagad[ao]s?|desativad[ao]|encerrad[ao])\b.{0,70}\b(?:faca|realize) (?:a |sua )?(?:verificacao|validacao|confirmacao)\b/,
  ],
};
