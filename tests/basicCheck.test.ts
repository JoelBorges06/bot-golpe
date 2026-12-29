import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';

it('does not sound like approval when only the local rules ran', async () => {
  const result = await analyzeMessage({ text: 'Oi, tudo bem? Passo aí mais tarde.' });
  expect(result.riskLevel).toBe('low');
  expect(result.formattedMessage).toContain('Isso não garante que a mensagem é verdadeira');
  expect(result.formattedMessage).toContain('*não faça* antes de confirmar');
});

it.each([
  ['Seu filho comprou comigo e falta quitar 80 reais', '*dinheiro*'],
  ['Seu cadastro precisa de um documento novo', '*dados pessoais ou cartão*'],
  ['Olha esse aplicativo de receitas', '*link ou aplicativo*'],
])('gives the matching care for %s', async (text, topic) => {
  const { riskLevel, formattedMessage } = await analyzeMessage({ text, skipAI: true });
  expect(riskLevel).toBe('low');
  expect(formattedMessage).toContain(topic);
});

it('warns when someone asks for the three numbers behind the card', async () => {
  const level = async (text: string) => (await analyzeMessage({ text, skipAI: true })).riskLevel;
  expect(await level('Estornamos a compra, só confirme os três números no verso')).toBe('medium');
  expect(await level('O telefone do banco fica no verso do cartão')).toBe('low');
});

it('warns about the threat of removing the power meter', async () => {
  const level = async (text: string) => (await analyzeMessage({ text, skipAI: true })).riskLevel;
  expect(await level('O medidor será removido. Negocie com o setor de cobrança neste WhatsApp')).not.toBe('low');
  expect(await level('O medidor antigo foi retirado e o novo já está funcionando')).toBe('low');
});

it('warns about the caller who asks "guess who this is" and then for money', async () => {
  const level = async (text: string) => (await analyzeMessage({ text, skipAI: true })).riskLevel;
  expect(await level('Vovô, adivinha quem é! Tô precisando de 900 para o conserto')).not.toBe('low');
  expect(await level('Vovô, adivinha quem é que vai te visitar no domingo!')).toBe('low');
});

it('warns about the friend who multiplied the money', async () => {
  const level = async (text: string) => (await analyzeMessage({ text, skipAI: true })).riskLevel;
  expect(await level('Investi mil e virou 12 mil em um dia, chama a Maria no Insta')).not.toBe('low');
  expect(await level('Investi mil reais na poupança no ano passado')).toBe('low');
});

it('warns about the full mailbox that asks for the password', async () => {
  const level = async (text: string) => (await analyzeMessage({ text, skipAI: true })).riskLevel;
  expect(await level('Seu e-mail ficará cheio e será apagado. Entre com sua senha aqui')).not.toBe('low');
  expect(await level('Seu e-mail está cheio, apaga umas fotos antigas')).toBe('low');
});

it('warns about the foreign suitor with the held luggage', async () => {
  const level = async (text: string) => (await analyzeMessage({ text, skipAI: true })).riskLevel;
  expect(await level('Sou piloto americano, vou te ver mas prenderam minhas malas com ouro')).not.toBe('low');
  expect(await level('Meu primo é piloto e perdeu a mala no aeroporto')).toBe('low');
});
