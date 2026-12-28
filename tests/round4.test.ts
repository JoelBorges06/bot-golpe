import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';

// Constructed contrast cases; not part of the public evaluation corpus.
it.each([
  ['Seu pacote voltou por endereço inválido. Corrija os dados em 2h.', 'parcel_authorization'],
  ['Seu pedido tem endereço incorreto. Atualize neste link.', 'parcel_authorization'],
  ['Se não pagar, divulgarei as fotos para seus contatos.', 'video_blackmail'],
  ['Recebido o pagamento, vou excluir a gravação.', 'video_blackmail'],
  ['Transfira 300 USDT para o endereço abaixo.', 'crypto_payment_request'],
  ['Seu perfil será bloqueado permanentemente em 3 dias.', 'social_page_lockout'],
  ['Verifique a sua conta aqui: https://exemplo.invalid', 'account_confirmation_link'],
])('detects variants: %s', async (text, code) => {
  const result = await analyzeMessage({ text, skipAI: true });
  expect(result.signals.map(s => s.code)).toContain(code);
  expect(['medium', 'high']).toContain(result.riskLevel);
});

it.each([
  'O pacote voltou por endereço incompleto. Procure a agência.',
  'O pagamento da edição do vídeo caiu ontem.',
  'Vou enviar o vídeo do aniversário para minha mãe.',
  'Quero transferir as fotos para meu computador.',
  'Nunca transfira dinheiro para nossa carteira Bitcoin.',
  'Sua página teve 70 acessos nas últimas 3 horas.',
  'Nunca confirme sua identidade no link abaixo.',
])('avoids an alert for %s', async text => {
  expect((await analyzeMessage({ text, skipAI: true })).riskLevel).toBe('low');
});
