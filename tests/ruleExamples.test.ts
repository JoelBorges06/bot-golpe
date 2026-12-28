import { expect, it } from 'vitest';
import { runHeuristicAnalysis } from '../src/core/heuristics.js';

const examples = [
  ["advance_fee_release", "Pague uma tarifa para liberar seu saldo.", "A tarifa foi descontada da venda."],
];

for (const [code, positive, negative] of examples) {
  it(code + ' detects the relevant request', () => {
    expect(runHeuristicAnalysis(positive, []).map(s => s.code)).toContain(code);
  });

  it(code + ' ignores a similar benign phrase', () => {
    expect(runHeuristicAnalysis(negative, []).map(s => s.code)).not.toContain(code);
  });
}
