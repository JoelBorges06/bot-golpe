import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';
import { benignControls, reportedSms } from './smsExamples.js';

it.each(reportedSms)('flags reported callback SMS: %s', async text => {
  const result = await analyzeMessage({ text, skipAI: true });
  expect(result.riskLevel).toBe('high');
  expect(result.signals.map(s => s.code)).toContain('bank_callback_sms');
});

it.each(benignControls)('keeps a routine notice or safety tip low: %s', async text => {
  expect((await analyzeMessage({ text, skipAI: true })).riskLevel).toBe('low');
});

it.each([
  ['Acesso autorizado. Não foi você? Ligue 0800 000 0000', 'bank_callback_sms'],
  ['Pix em análise. Conteste na central 0800-000-0000', 'bank_callback_sms'],
  ['Transação no cartão. Não reconhece? Entre em contato (00) 0000-0000', 'bank_callback_sms'],
  ['Nunca informe sua senha. Me passe o código de verificação.', 'verification_code_request'],
  ['Não instale o AnyDesk. Baixe o RustDesk e compartilhe a tela.', 'remote_access_app'],
  ['Abra o app oficial e envie sua senha.', 'ask_credentials_or_code'],
  ['Não compartilhe a tela. Instale este aplicativo de suporte remoto.', 'remote_access_app'],
])('retains the actionable request in %s', async (text, code) => {
  const result = await analyzeMessage({ text, skipAI: true });
  expect(result.signals.map(s => s.code)).toContain(code);
});
