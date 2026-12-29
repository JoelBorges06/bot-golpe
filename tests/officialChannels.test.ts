import { expect, it } from 'vitest';
import { matchOfficialChannels } from '../src/core/officialChannels.js';

const ids = (text: string) => matchOfficialChannels(text).map((c) => c.id);

it.each([
  'Continua no menu do restaurante',
  'Fui de railway',
  'Receita de bolo na caixa de sapato',
  'O score do jogo',
])('does not suggest a bank or agency for "%s"', (text) => {
  expect(ids(text)).toEqual([]);
});

it.each([
  ['Sua restituição caiu na malha fina', 'receita-federal'],
  ['CAIXA ECONÔMICA: conta suspensa', 'caixa'],
  ['BB: seus pontos vencem hoje', 'banco-do-brasil'],
  ['Aviso do Itaú.', 'itau'],
  ['Prova de vida do INSS', 'inss'],
  ['Acesse gov.br', 'receita-federal'],
  ['Atenção, aposentados', 'inss'],
])('still finds the official channel in "%s"', (text, id) => {
  expect(ids(text)).toContain(id);
});
