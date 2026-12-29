import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';
import { detectEmergency } from '../src/core/emergency.js';
import own from './cases/idosos.json';
import generated from './cases/geradas.json';
import round3 from './cases/rodada3.json';
import round4 from './cases/rodada4.json';
import round5 from './cases/rodada5.json';
import round6 from './cases/rodada6.json';
import round7 from './cases/rodada7.json';
import round8 from './cases/rodada8.json';
import round9 from './cases/rodada9.json';
import round10 from './cases/rodada10.json';
import round11 from './cases/rodada11.json';
import round12 from './cases/rodada12.json';

// "naoDetectadas" lista, no mesmo arquivo, os casos que as regras locais ainda perdem.
const cases = { ...own, geradas: generated.regressao, rodada3: round3, rodada4: round4, rodada5: round5, rodada6: round6, rodada7: round7, rodada8: round8, rodada9: round9, rodada10: round10, rodada11: round11, rodada12: round12 };

// Mensagens escritas para o projeto. Os grupos orientaram as regras e agora servem para regressão.
for (const [name, group] of Object.entries(cases)) {
  it(`protects older adults in the ${name} cases`, async () => {
    const errors: string[] = [];
    for (const kind of ['golpes', 'legitimas'] as const) {
      for (const text of group[kind]) {
        const { riskLevel, signals } = await analyzeMessage({ text, skipAI: true });
        const alert = riskLevel === 'high' || riskLevel === 'medium';
        if (alert !== (kind === 'golpes')) {
          errors.push(`${kind} ${riskLevel} [${signals.map((s) => s.code).join(', ')}] ${text}`);
        }
      }
    }
    for (const kind of ['emergencias', 'naoEmergencias'] as const) {
      for (const text of group[kind]) {
        if (Boolean(detectEmergency(text)) !== (kind === 'emergencias')) errors.push(`${kind}: ${text}`);
      }
    }
    expect(errors).toEqual([]);
  });
}
