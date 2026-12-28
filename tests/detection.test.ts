import { expect, it, vi } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';

it.each([
  ['verification_code_request', 'Me passa o código que chegou no SMS?'],
  ['verification_code_request', 'Manda o PIN de verificação pra mim.'],
  ['fake_relative_new_number', 'Oi, mãe! Esse é meu novo número.\nFaz um Pix pra mim?'],
  ['pix_wrong_recipient', 'Fiz um Pix por engano. Pode devolver para outra chave?'],
  ['pix_wrong_recipient', 'Enviei o ＰＩＸ errado.\nDevolve nessa chave aqui.'],
  ['safe_account_transfer', 'Trans\u200bfira seu saldo\npara uma conta de segurança.'],
  ['safe_account_transfer', 'Precisamos de uma transferência de teste para cancelar a compra.'],
  ['legal_advance_fee', 'Ganhamos a causa! Para receber, precisa pagar as custas.'],
  ['legal_advance_fee', 'Deposite a taxa para liberar seu precatório.'],
  ['paid_task_deposit', 'Trabalhe avaliando sites e curtindo fotos. Deposite 50 para liberar as tarefas.'],
  ['paid_task_deposit', 'Receba para curtir vídeos. Faça um depósito inicial.'],
  ['fake_bank_central', 'Um motoboy vai recolher seu cartão. Informe a senha.'],
])('detects %s locally in %s', async (code, text) => {
  const result = await analyzeMessage({ text, skipAI: true });
  expect(result.signals.map(s => s.code)).toContain(code);
  expect(result.riskLevel).toBe('high');
});

it.each([
  'O motoboy chegou com o almoço.',
  'O motoboy aceita cartão de crédito?',
  'O portador deste convite pode levar acompanhante.',
  'Recebi seu Pix, obrigada!',
  'Recebeu Pix por engano? Nunca devolva para outra chave.',
  'Não transfira dinheiro para uma suposta conta segura.',
  'Ganhamos a causa! Vamos comemorar no domingo?',
  'Vou curtir vídeos depois de terminar as tarefas.',
  'Como deixar minha conta segura?',
])('keeps low risk for %s', async text => {
  expect((await analyzeMessage({ text, skipAI: true })).riskLevel).toBe('low');
});

it('combines caption and transcript and rejects a conflicting AI summary without a link', async () => {
  const aiRunner = vi.fn().mockResolvedValue({
    riskLevel: 'low', confidence: 0.95, summary: 'Parece legítimo.',
    signals: [], recommendedActions: [], imageTranscription: 'Devolve em outra chave?',
  });
  const result = await analyzeMessage({
    text: 'Fiz um Pix por engano.',
    image: { buffer: Buffer.from('test'), mimeType: 'image/png' },
  }, { aiRunner, geminiConfig: { apiKey: 'test', model: 'test', timeoutMs: 5000 } });
  expect(result.riskLevel).toBe('high');
  expect(result.summary).not.toContain('legítimo');
  expect(result.formattedMessage).toContain('outra chave');
});
