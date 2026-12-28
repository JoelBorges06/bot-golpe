import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';

it.each([
  ['Nunca pague taxas. Para concluir, pague a taxa para liberar seu saldo.', 'advance_fee_release'],
  ['Não faça um Pix para desconhecidos. Envie um Pix para mim.', 'payment_pix_pressure'],
  ['Não cobramos taxas de inscrição. Depósito para o exame admissional será reembolsado no primeiro salário.', 'hiring_conditions'],
  ['Para obter o crédito, você precisa adiantar o seguro prestamista.', 'advance_fee_release'],
  ['Salve o meu número e abra o link para acompanhar o pagamento.', 'unverified_release_link'],
  ['Responda esta mensagem com seus dados bancários.', 'ask_credentials_or_code'],
  ['Feche o acordo hoje ou vamos iniciar o protesto.', 'debt_collection_pressure'],
  ['Não solicitamos pagamento antecipado. Mande sua senha.', 'ask_credentials_or_code'],
])('retains an alert for %s', async (text, code) => {
  const result = await analyzeMessage({ text, skipAI: true });
  expect(result.signals.map(s => s.code)).toContain(code);
  expect(['medium', 'high']).toContain(result.riskLevel);
});

it.each([
  'A taxa da plataforma já foi descontada do saldo da venda.',
  'O seguro prestamista é opcional e pode ser cancelado.',
  'A empresa não cobra pelo exame admissional.',
  'Seu exame admissional foi agendado para segunda-feira.',
  'O cartório confirmou a baixa do protesto.',
  'Nunca faça um Pix para um desconhecido.',
  'Não pague a taxa para liberar seu saldo.',
  'Não é necessário pagar um seguro prestamista para receber o empréstimo.',
  'Não responda este e-mail com seus dados bancários.',
  'Não é necessário concluir um curso para a contratação.',
  'Para a contratação não é necessário concluir o curso.',
])('keeps ordinary notices and warnings low: %s', async text => {
  expect((await analyzeMessage({ text, skipAI: true })).riskLevel).toBe('low');
});
