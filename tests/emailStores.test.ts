import { expect, it } from 'vitest';
import { analyzeEmail, emailSchema } from '../src/core/email.js';

const risk = async (from: string) => {
  const text = `---------- Forwarded message ---------\nDe: ${from}\nDate: seg, 29 de dez\n\nSua compra foi registrada.`;
  return (await analyzeEmail(emailSchema.parse({ from: 'ana@gmail.com', text }))).analysis?.riskLevel;
};

it('warns when a store writes from a personal or disguised address', async () => {
  expect(await risk('Mercado Livre <compras@outlook.com>')).toBe('high');
  expect(await risk('Amazon <promo@amaz0n-br.com>')).toBe('high');
});

it('accepts a store that uses its own or a partner address', async () => {
  expect(await risk('Amazon.com.br <envio@amazon.com.br>')).toBe('low');
  expect(await risk('Magalu <noticias@envios.parceiro.com.br>')).toBe('low');
  expect(await risk('Pedro <pedro@gmail.com>')).toBe('low');
});
