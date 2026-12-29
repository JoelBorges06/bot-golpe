import type { analyzeWithGemini, GeminiConfig } from './geminiAnalyzer.js';
import type { AIAnalysisOutput } from './types.js';

const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 800;
/** Below this there is no realistic chance of getting an answer back. */
const MIN_ATTEMPT_MS = 1000;
// 429 is left out: an exhausted quota does not recover in seconds and retries would burn it
const TEMPORARY_STATUS = new Set([408, 500, 502, 503, 504]);

function isTemporaryFailure(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === 'number') return TEMPORARY_STATUS.has(status);
  // fetch reports network failures as TypeError; a truncated reply fails in JSON.parse
  return error instanceof TypeError || error instanceof SyntaxError;
}

/**
 * Retries temporary AI failures. All attempts share the configured timeout,
 * so the person never waits longer than they would for a single slow call.
 */
export async function runAIWithRetry(
  runAI: typeof analyzeWithGemini,
  params: Parameters<typeof analyzeWithGemini>[0],
  geminiConfig: GeminiConfig,
  baseDelayMs = BASE_DELAY_MS
): Promise<AIAnalysisOutput> {
  const deadline = Date.now() + geminiConfig.timeoutMs;
  let timeoutMs = geminiConfig.timeoutMs;

  for (let attempt = 1; ; attempt += 1) {
    let failure: unknown;
    try {
      const result = await runAI(params, { ...geminiConfig, timeoutMs });
      if (result) return result;
      failure = new Error('Resposta da IA vazia ou inválida');
    } catch (error) {
      if (!isTemporaryFailure(error)) throw error;
      failure = error;
    }

    const delay = baseDelayMs * 2 ** (attempt - 1);
    timeoutMs = deadline - Date.now() - delay;
    if (attempt >= MAX_ATTEMPTS || timeoutMs < MIN_ATTEMPT_MS) throw failure;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}
