import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';
import { analyzePixCopiaECola } from '../src/core/paymentAnalyzer.js';
import { buildValidPix } from './pixExample.js';

it('reads a Pix code without identifier (***)', () => {
  const found = analyzePixCopiaECola(buildValidPix('JOAO DA SILVA', 'SAO PAULO', '150.00', '***'));
  expect(found).toMatchObject({ crcValid: true, recipientName: 'JOAO DA SILVA', amount: 150 });
});

it('reads a Pix code with punctuation in the name', () => {
  expect(analyzePixCopiaECola(buildValidPix("M & A D'AVILA", 'SAO PAULO', '10.00'))?.recipientName).toBe("M & A D'AVILA");
});

it('reads only the code when there is text or another code around it', () => {
  const first = buildValidPix('ANA LIMA', 'RECIFE', '20.00', '***');
  const second = buildValidPix('BIA REIS', 'NATAL', '30.00', '***');
  expect(analyzePixCopiaECola(`Pague aqui: ${first} ou ${second} obrigado!`)).toMatchObject({ crcValid: true, recipientName: 'ANA LIMA' });
});

it('still warns about a changed code', () => {
  const code = buildValidPix('ANA LIMA', 'RECIFE', '20.00', '***').replace('ANA', 'EVA');
  expect(analyzePixCopiaECola(code)?.crcValid).toBe(false);
});

it('compares the receiver with the institution in the message', async () => {
  const text = `Receita Federal: segue o código ${buildValidPix('JOAO DA SILVA', 'SAO PAULO', '150.00', '***')}`;
  const { payments, riskLevel } = await analyzeMessage({ text, skipAI: true });
  expect(payments[0]?.warnings.join(' ')).toContain('JOAO DA SILVA');
  expect(riskLevel).toBe('high');
});

it.each(['latin1', 'utf8'] as const)('does not call an accented name a changed code (%s)', (encoding) => {
  const code = buildValidPix('JOÃO CONCEIÇÃO', 'SÃO PAULO', '150.00', '***', encoding);
  expect(analyzePixCopiaECola(code)).toMatchObject({
    crcValid: true,
    recipientName: 'JOÃO CONCEIÇÃO',
    recipientCity: 'SÃO PAULO',
    amount: 150,
  });
  expect(analyzePixCopiaECola(code.replace('150.00', '950.00'))?.crcValid).toBe(false);
});
