import { expect, it } from 'vitest';
import { analyzeBoleto } from '../src/core/paymentAnalyzer.js';

const VALID = '23793.38128 60000.000004 00000.000406 1 84340000019900';

it('accepts a boleto whose check digits match', () => {
  expect(analyzeBoleto(VALID)).toMatchObject({ checkDigitsFail: false, riskPoints: 0, amount: 199 });
});

it('warns when one number of the boleto was changed', () => {
  const changed = analyzeBoleto(VALID.replace('38128', '39128'));
  expect(changed).toMatchObject({ checkDigitsFail: true });
  expect(changed?.warnings[0]).toContain('não conferem');
});
