import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';

// Constructed contrasts, kept separate from the public excerpts.
it.each([
  ['Entre no Meu INSS. Informe seu CPF e senha pelo WhatsApp.', 'ask_credentials_or_code'],
  ['Entre no Meu INSS - Informe seu CPF e senha. Responda com os dados.', 'ask_credentials_or_code'],
  ['Entre no Meu INSS * Informe seu CPF e senha * Clique em https://exemplo.invalid', 'ask_credentials_or_code'],
  ['Abra o aplicativo Meu INSS. Compartilhe a tela.', 'remote_access_app'],
  ['Abra o aplicativo Meu INSS no celular e instale o AnyDesk.', 'remote_access_app'],
  ['Abra o app e clique em “Entrar”. Informe seu CPF e a senha do Gov.br. Envie o código SMS.', 'verification_code_request'],
  ['Seu pedido foi retido pela alfândega. Temos uma atualização positiva: pague a taxa.', 'fake_delivery'],
  ['Seu pedido foi retido pela alfândega. Reembolso processado: https://exemplo.invalid', 'fake_delivery'],
  ['Pontos disponíveis para resgate, prestes a vencer. Mande sua senha.', 'ask_credentials_or_code'],
  ['Pix autorizado. Não reconhece o Pix? Ligue para 0800 000 0000.', 'bank_callback_sms'],
])('keeps the risk signal in %s', async (text, code) => {
  const result = await analyzeMessage({ text, skipAI: true });
  expect(result.signals.map(s => s.code)).toContain(code);
  expect(['high', 'medium']).toContain(result.riskLevel);
});
