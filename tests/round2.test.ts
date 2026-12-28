import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';

const billing = 'Sua conta está suspensa. Atualize os dados de pagamento para continuar ouvindo.';

it.each([
  [billing + ' Acesse https://exemplo.invalid', 'urgency_threat'],
  [billing + ' Responda aqui.', 'urgency_threat'],
  [billing + ' Envie o número do cartão.', 'ask_credentials_or_code'],
  ['Não informe CPF. Agora mande a senha para mim.', 'ask_credentials_or_code'],
  ['Nunca envie documentos. Me passe o código que chegou no SMS.', 'verification_code_request'],
  ['A entrega foi suspensa por pendência fiscal. Pague via Pix.', 'parcel_tax_hold'],
  ['Ganhe 700 reais por dia avaliando hotéis.', 'daily_income_pitch'],
  ['Trabalho de meio período para ganhar R$ 900 por dia.', 'daily_income_pitch'],
])('retains a warning for %s', async (text, expected) => {
  const result = await analyzeMessage({ text, skipAI: true });
  expect(result.signals.map(signal => signal.code)).toContain(expected);
  expect(['high', 'medium']).toContain(result.riskLevel);
});

it.each([
  'Tenho duas tarefas para entregar por dia.',
  'Vaga de meio período. Vale refeição de R$ 30 por dia.',
  'Não envie documentos ou dados bancários por telefone.',
  'Meu contador resolveu a pendência fiscal do ano passado.',
  billing,
])('avoids an alert for %s', async text => {
  expect((await analyzeMessage({ text, skipAI: true })).riskLevel).toBe('low');
});
