import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';

it('does not sound like approval when only the local rules ran', async () => {
  const result = await analyzeMessage({ text: 'Oi, tudo bem? Passo aí mais tarde.' });
  expect(result.riskLevel).toBe('low');
  expect(result.formattedMessage).toContain('Isso não garante que a mensagem é verdadeira');
  expect(result.formattedMessage).toContain('*não faça* antes de confirmar');
});
