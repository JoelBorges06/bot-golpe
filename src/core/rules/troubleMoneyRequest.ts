import { TROUBLE_AND_MONEY_REQUEST } from '../moneyRequest.js';
import type { HeuristicRule } from './index.js';

export const troubleMoneyRequest: HeuristicRule = {
  code: 'trouble_money_request',
  category: 'social_engineering',
  severity: 'medium',
  weight: 30,
  title: 'História de problema seguida de pedido de dinheiro',
  explanation: 'Golpistas contam que foram roubados ou tiveram a conta bloqueada para pedir dinheiro. Ligue para a pessoa no número que você já tinha antes de pagar.',
  patterns: [TROUBLE_AND_MONEY_REQUEST],
};
