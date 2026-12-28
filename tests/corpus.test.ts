import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';
import ajuste from './corpus/ajuste.json';
import avaliacao from './corpus/avaliacao.json';
import revisao from './corpus/revisao.json';
import comparacao from './corpus/comparacao.json';
import rodada2 from './corpus/rodada2.json';
import rodada3 from './corpus/rodada3.json';
import rodada4 from './corpus/rodada4.json';

const groups = { ajuste, avaliacao, revisao, comparacao, rodada2, rodada3, rodada4 };

it('keeps unique excerpts with public sources', () => {
  const rows = Object.values(groups).flatMap(group => [...group.suspeitas, ...group.legitimas]);
  const messages = new Set<string>();
  for (const [text, source] of rows) {
    expect(new URL(source).protocol).toBe('https:');
    expect(text.trim()).not.toBe('');
    messages.add(text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''));
  }
  expect(messages.size).toBe(rows.length);
});

const percent = (n: number, d: number) => d ? (100 * n / d).toFixed(1) + '%' : '—';

for (const [name, group] of Object.entries(groups)) {
  it('measures local detection on ' + name, async () => {
    let tp = 0, fp = 0, tn = 0, fn = 0;
    const errors: string[] = [];
    for (const label of ['suspeitas', 'legitimas'] as const) {
      for (const [index, [text]] of group[label].entries()) {
        const { riskLevel, signals } = await analyzeMessage({ text, skipAI: true });
        expect(riskLevel).not.toBe('unknown');
        const alert = riskLevel === 'high' || riskLevel === 'medium';
        if (label === 'suspeitas') {
          if (alert) tp++;
          else fn++;
        } else if (alert) fp++;
        else tn++;
        if (alert !== (label === 'suspeitas')) {
          errors.push(`${label}[${index}] ${riskLevel} ${signals.map(s => s.code).join(', ')}`);
        }
      }
    }
    console.log(name, {
      tp, fp, tn, fn, precisao: percent(tp, tp + fp), sensibilidade: percent(tp, tp + fn),
      falsosPositivos: percent(fp, fp + tn), acuracia: percent(tp + tn, tp + tn + fp + fn), errors,
    });
    expect(errors).toEqual([]);
  });
}
