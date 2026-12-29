import type { HeuristicRule } from './index.js';

export const advanceFeeRelease: HeuristicRule = {
  code: 'advance_fee_release',
  category: 'payment',
  severity: 'high',
  weight: 46,
  title: 'Cobrança para liberar dinheiro ou concluir uma venda',
  explanation: 'Abra a plataforma por conta própria e confira o saldo. Não envie dinheiro para receber uma venda ou desbloquear um saque.',
  patterns: [
    /\b(?:pague|deposite|transfira)\b.{0,15}\d[\d.,]*.{0,25}\b(?:cadastro|inscricao|matricula|documentacao|taxa)\b.{0,30}\b(?:garanta|garantir|receba|receber|libere|liberar)\b/,
    /\b(?:emprestimo|credito|financiamento)\b.{0,80}\b(?:basta|so|somente|apenas)\b.{0,10}\bpagar\b/,
    /\b(taxa|tarifa)\b.{0,45}\b(liberar|liberacao|creditar)\b.{0,26}\b(valores|saldo|saque|dinheiro|venda|pagamento)\b/,
    /\bprimeira venda\b.{0,85}\b(reembolsad[ao]|pago|paga|pagar|ressarci[rd]\w*)\b.{0,18}\btaxa\b/,
    /\b(pague|pagamento|pagar)\b.{0,18}\btaxa de (ativacao|venda)\b.{0,60}\b(venda|creditar|saldo)\b/,
    /\b(cancelara|cancelaremos|cancelar)\b.{0,26}\bvenda\b.{0,48}\b(pagar|cobrada|cobrar)\b.{0,15}\bmulta\b/,
    /\b(emprestimo|credito)\b.{0,65}\b(pagar|depositar|adiantar)\b.{0,15}\bseguro prestamista\b/,
    /\b(pix|pague|deposito|transferencia)\b.{0,25}\bseguro prestamista\b.{0,95}\b(liberacao|liberar)\b.{0,20}\b(credito|emprestimo)\b/,
  ],
};
