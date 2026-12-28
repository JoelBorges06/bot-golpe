import type { HeuristicRule } from './index.js';

export const paidTaskDeposit: HeuristicRule = {
  code: 'paid_task_deposit',
  category: 'prize',
  severity: 'high',
  weight: 48,
  title: 'Pedido de depósito para ganhar com tarefas',
  explanation: 'Desconfie de trabalhos que exigem dinheiro para liberar tarefas, comissões ou saques.',
  patterns: [
    /\b(curtir videos|curtir fotos|avaliar produtos|avaliar hoteis|tarefas remuneradas|tarefas pagas|missoes pagas)\b.{0,120}\b(deposite|faca (um )?(deposito|pix)|pague (uma |a )?taxa|recarregue (a |sua )?conta)\b/,
    /\b(deposite|faca (um )?deposito|recarregue (a |sua )?conta)\b.{0,50}\b(liberar|desbloquear)\b.{0,30}\b(tarefas?|missoes|comissao|comissoes|saque)\b/,
  ],
};
