import { expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';
import type { analyzeWithGemini } from '../src/core/geminiAnalyzer.js';
import { sanitizeSensitiveData } from '../src/core/privacy.js';

it('hides a CPF inside a suspicious link from the AI', async () => {
  let sent = '';
  const aiRunner: typeof analyzeWithGemini = async (params) => {
    sent = JSON.stringify(params);
    return { riskLevel: 'high', confidence: 1, summary: 'Golpe.', signals: [], recommendedActions: [] };
  };
  await analyzeMessage(
    { text: 'veja https://receita-cpf.top/?cpf=529.982.247-25&x=1' },
    { geminiConfig: { apiKey: 'chave-de-teste', model: 'teste', timeoutMs: 3000 }, aiRunner }
  );
  expect(sent).toContain('receita-cpf.top');
  expect(sent).not.toContain('529.982.247-25');
});

it.each([
  ['a senha do meu cartão é 1234', '1234'],
  ['senha do banco: 998877', '998877'],
  ['senha: abc123', 'abc123'],
  ['senha do cartão de crédito: 4321', '4321'],
  ['minha senha é gatinho', 'gatinho'],
  ['o cvv é 123', '123'],
  ['código de segurança do cartão 4321', '4321'],
])('masks the secret in "%s"', (text, secret) => {
  expect(sanitizeSensitiveData(text).sanitizedText).not.toContain(secret);
});

it.each(['Atualize sua senha https://conta-acesso123.com/entrar', 'Troque a senha: www.banco24.com', 'Nova senha banco24-seguro.top/a', 'Digite a senha em conta123.com.br', 'A senha é pessoal, não passe a ninguém.', 'Esqueci a senha do cartão em 2020', 'Informe a senha e o código', 'Senha de 6 dígitos'])(
  'leaves "%s" as it is',
  (text) => {
    expect(sanitizeSensitiveData(text).sanitizedText).toBe(text);
  }
);
