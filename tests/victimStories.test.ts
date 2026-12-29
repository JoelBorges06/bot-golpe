import { expect, it } from 'vitest';
import { detectEmergency } from '../src/core/emergency.js';

it('helps who paid a fee for a loan that never came', () => {
  expect(detectEmergency('Paguei uma taxa do empréstimo e nunca caiu o dinheiro')?.type).toBe('paid');
  expect(detectEmergency('Paguei a taxa do cartório hoje cedo')).toBeNull();
});
