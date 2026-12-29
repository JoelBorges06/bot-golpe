import type { HeuristicRule } from './index.js';

export const sellerRelease: HeuristicRule = {
  code: 'seller_release',
  category: 'payment',
  severity: 'medium',
  weight: 30,
  title: 'Comprador com pressa para levar o produto',
  explanation: 'Comprovante pode ser falso. Só entregue o produto depois de ver o dinheiro na sua conta, pelo aplicativo do banco.',
  patterns: [
    /^(?=.*\b(?:comprovante|ja (?:fiz o )?(?:paguei|pagamento|pix)|pagamento (?:feito|agendado))\b)(?=.*(?<!nao |nunca )\b(?:liber[ae]|entreg(?:ue|a)|despach[ae]|pode (?:liberar|entregar|enviar))\b.{0,20}\b(?:veiculo|carro|moto|produto|mercadoria|aparelho|celular|item)\b)/,
  ],
};
