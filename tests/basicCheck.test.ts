import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';

it('does not sound like approval when only the local rules ran', async () => {
  const result = await analyzeMessage({ text: 'Oi, tudo bem? Passo aí mais tarde.' });
  expect(result.riskLevel).toBe('low');
  expect(result.formattedMessage).toContain('Isso não garante que a mensagem é verdadeira');
  expect(result.formattedMessage).toContain('*não faça* antes de confirmar');
});

it.each([
  ['Seu filho comprou comigo e falta quitar 80 reais', '*dinheiro*'],
  ['Seu cadastro precisa de um documento novo', '*dados pessoais ou cartão*'],
  ['Olha esse aplicativo de receitas', '*link ou aplicativo*'],
])('gives the matching care for %s', async (text, topic) => {
  const { riskLevel, formattedMessage } = await analyzeMessage({ text, skipAI: true });
  expect(riskLevel).toBe('low');
  expect(formattedMessage).toContain(topic);
});
