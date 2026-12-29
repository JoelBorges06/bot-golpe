import { describe, expect, it, vi } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';

const SUBTLE_SCAM =
  'Oi, dona Maria! Lembra de mim? Conheci seu marido no trabalho. Podemos conversar hoje à noite?';
const overloaded = () => Object.assign(new Error('high demand'), { status: 503 });
const aiAnswer = {
  riskLevel: 'high' as const,
  confidence: 0.9,
  summary: 'Falso conhecido pedindo dinheiro.',
  signals: [],
  recommendedActions: [],
};

function options(aiRunner: ReturnType<typeof vi.fn>, timeoutMs = 5000) {
  return {
    geminiConfig: { apiKey: 'fake-test-key', model: 'fake-model', timeoutMs },
    aiRunner: aiRunner as never,
    aiRetryDelayMs: 0,
  };
}

describe('AI failures', () => {
  it('retries a temporary failure and uses the AI answer', async () => {
    const ai = vi.fn().mockRejectedValueOnce(overloaded()).mockResolvedValue(aiAnswer);
    const result = await analyzeMessage({ text: SUBTLE_SCAM }, options(ai));

    expect(ai).toHaveBeenCalledTimes(2);
    expect(result.engine).toBe('hybrid');
    expect(result.riskLevel).toBe('high');
    expect(result.formattedMessage).not.toMatch(/incompleta/i);
  });

  it('retries an empty AI answer', async () => {
    const ai = vi.fn().mockResolvedValueOnce(null).mockResolvedValue(aiAnswer);
    const result = await analyzeMessage({ text: SUBTLE_SCAM }, options(ai));

    expect(ai).toHaveBeenCalledTimes(2);
    expect(result.engine).toBe('hybrid');
  });

  it('never reassures the person when every attempt fails', async () => {
    const ai = vi.fn().mockRejectedValue(overloaded());
    const result = await analyzeMessage({ text: SUBTLE_SCAM }, options(ai));

    expect(ai).toHaveBeenCalledTimes(3);
    expect(result).toMatchObject({ engine: 'ai_fallback', incomplete: true, riskLevel: 'unknown' });
    expect(result.formattedMessage).toContain('ANÁLISE INCOMPLETA');
    expect(result.formattedMessage).toContain('familiar de confiança');
    expect(result.formattedMessage).not.toContain('NÃO VI SINAIS FORTES');
    expect(result.familyShareMessage).toContain('ANÁLISE INCOMPLETA');
    expect(result.familyShareMessage).not.toContain('/100');
  });

  it('keeps the local high-risk alert and says the analysis is incomplete', async () => {
    const ai = vi.fn().mockRejectedValue(overloaded());
    const result = await analyzeMessage(
      { text: 'URGENTE: seu CPF será bloqueado hoje! Pague via Pix em gov-cpf-taxa.top' },
      options(ai)
    );

    expect(result.riskLevel).toBe('high');
    expect(result.formattedMessage).toContain('POSSÍVEL GOLPE');
    expect(result.formattedMessage).toContain('Análise incompleta');
  });

  it('does not say media reading is disabled when it only failed', async () => {
    const media = { buffer: Buffer.from('x'), mimeType: 'application/octet-stream' };
    for (const input of [{ image: media }, { audio: media }]) {
      const result = await analyzeMessage(input, options(vi.fn().mockRejectedValue(overloaded())));
      expect(result.formattedMessage).toContain('ANÁLISE INCOMPLETA');
      expect(result.formattedMessage).not.toContain('desativada');
    }
  });

  it('does not spend more quota when the limit is reached', async () => {
    const ai = vi.fn().mockRejectedValue(Object.assign(new Error('quota'), { status: 429 }));
    const result = await analyzeMessage({ text: SUBTLE_SCAM }, options(ai));

    expect(ai).toHaveBeenCalledOnce();
    expect(result.incomplete).toBe(true);
  });

  it('does not repeat a permanent failure', async () => {
    const ai = vi.fn().mockRejectedValue(Object.assign(new Error('invalid key'), { status: 400 }));
    const result = await analyzeMessage({ text: SUBTLE_SCAM }, options(ai));

    expect(ai).toHaveBeenCalledOnce();
    expect(result.incomplete).toBe(true);
  });

  it('does not retry when the shared timeout is almost spent', async () => {
    const ai = vi.fn().mockRejectedValue(overloaded());
    await analyzeMessage({ text: SUBTLE_SCAM }, options(ai, 500));

    expect(ai).toHaveBeenCalledOnce();
  });

  it('does not flag local-only mode as incomplete', async () => {
    const result = await analyzeMessage({ text: 'Oi vó, chego domingo para o almoço.' });

    expect(result.riskLevel).toBe('low');
    expect(result.incomplete).toBe(false);
  });
});
