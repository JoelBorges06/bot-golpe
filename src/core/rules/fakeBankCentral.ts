import type { HeuristicRule } from './index.js';

export const fakeBankCentral: HeuristicRule = {
  code: 'fake_bank_central',
  category: 'impersonation',
  severity: 'high',
  weight: 35,
  title: 'Possível golpe da falsa central de banco',
  explanation: 'Criminosos fingem ser funcionários de segurança do banco para assustar com compras falsas ou pedir que você entregue seu cartão a um motoboy.',
  patterns: [
    /\b(?:compra|transacao|pix)\b.{0,80}\b(?:digite|aperte|tecle) \d\b/,
    /\b(?:mantenha-se|permaneca|continue|fique) na linha\b/,
    /\bsiga (?:os passos|as (?:orientacoes|instrucoes)) d[oea]s? (?:nosso |nossa )?(?:atendente|central|gerente|suporte)\b/,
    /^(?=.*\b(?:recolher|pegar|buscar|retirar) (?:o |seu |o seu )?cartao\b)(?=.*\b(?:senha|envelope|na sua casa|passar ai|nosso funcionario)\b)/,
    /\b(central\s+de\s+seguranca|setor\s+de\s+fraude|departamento\s+antifraude|(?<!\bo )gerente\s+do\s+banco|suporte\s+do\s+banco)\b/,
    /\b(compra\s+(suspeita|nao\s+reconhecida)|transacao\s+suspeita|clonad[oa]|invasao\s+na\s+conta|tentativa\s+de\s+golpe\s+na\s+sua\s+conta)\b/,
    /\b(motoboy|portador|mensageiro)\b.{0,40}\b(buscar|recolher|retirar|pegar|coletar)\b.{0,25}\b(cartao|chip|senha)\b/,
    /\b(cartao|chip)\b.{0,45}\b(motoboy|portador|mensageiro)\b/,
    /\b(retirar o cartao|recolher o cartao|corte o cartao|nao corte o chip)\b/,
  ],
};
