import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';
import type { AIAnalysisOutput } from '../src/core/types.js';

const geminiConfig = { apiKey: 'chave-de-teste', model: 'teste', timeoutMs: 3000 };
const media = { buffer: Buffer.from('x'), mimeType: 'image/png' };
const unreadable = async (): Promise<AIAnalysisOutput> => ({
  riskLevel: 'unknown',
  confidence: 0.3,
  summary: 'Conteúdo ilegível.',
  signals: [],
  recommendedActions: [],
});
const analyze = (input: Parameters<typeof analyzeMessage>[0]) =>
  analyzeMessage(input, { geminiConfig, aiRunner: unreadable });

it('does not reassure when the AI could not read the photo', async () => {
  for (const text of ['o que acha disso?', undefined]) {
    const result = await analyze({ text, image: media });
    expect(result).toMatchObject({ riskLevel: 'unknown', incomplete: true });
    expect(result.formattedMessage).toContain('ANÁLISE INCOMPLETA');
    expect(result.formattedMessage).toContain('ler a foto');
    expect(result.formattedMessage).toContain('mais nítido');
  }
});

it('says when the audio could not be understood', async () => {
  const result = await analyze({ audio: { ...media, mimeType: 'audio/ogg' } });
  expect(result.formattedMessage).toContain('entender o áudio');
});

it('keeps the alert found in the caption', async () => {
  const result = await analyze({ text: 'Receita Federal: CPF bloqueado, pague em https://receita-cpf.top', image: media });
  expect(result).toMatchObject({ riskLevel: 'high', incomplete: true });
});
