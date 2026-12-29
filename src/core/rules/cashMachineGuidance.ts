import type { HeuristicRule } from './index.js';

export const cashMachineGuidance: HeuristicRule = {
  code: 'cash_machine_guidance',
  category: 'impersonation',
  severity: 'high',
  weight: 50,
  title: 'Orientação para usar o caixa eletrônico por telefone',
  explanation: 'Nenhum banco orienta operações no caixa por telefone. Desligue e fale com um funcionário dentro da agência.',
  patterns: [
    /^(?=.*\bva (?:ate )?(?:ao|o|a um|no) caixa(?: eletronico)?\b)(?=.*\b(?:orientar|orientacoes|siga|vou falar|vou te falar|instrucoes|na linha|no telefone|nao desligue)\b)/,
  ],
};
