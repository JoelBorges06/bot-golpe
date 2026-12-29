import { expect, it } from 'vitest';
import { detectEmergency } from '../src/core/emergency.js';

it('tells who had the phone stolen to block the bank and the line first', () => {
  const found = detectEmergency('roubaram meu celular na rua e tem o aplicativo do banco');
  expect(found?.type).toBe('stolen_phone');
  expect(found?.steps[0]).toContain('banco');
  expect(found?.steps[1]).toContain('operadora');
});

it('does not read a phone taken for repair as a theft', () => {
  expect(detectEmergency('Meu neto levou meu celular para consertar')).toBeNull();
});
