import { expect, it } from 'vitest';
import { analyzeUrl, analyzeUrlsInText, extractUrls } from '../src/core/urlAnalyzer.js';

it.each([
  'https://www.receitasnestle.com.br/bolo',
  'https://www.tudoreceitas.com/pudim',
  'https://caixadeferramentas.com.br',
  'https://zapier.com',
  'https://resgatedeanimais.org.br',
  'https://produto.mercadolivre.com.br/x',
  'https://shopee.com.br/x',
  'https://www.netflix.com/login',
  'https://www.itaucard.com.br',
  'https://banco.bradesco',
  'https://photos.app.goo.gl/x',
  'https://meu-album.web.app',
])('does not accuse the ordinary site %s', (url) => {
  expect(analyzeUrl(url).riskPoints).toBe(0);
});

it.each([
  'netflix-br.store/pagamento',
  'olxpay.app',
  'pedagio-digital.app/consulta',
  'magalu-ofertas.store',
  'livelo-pontos.app',
  'auxilio-brasil2026.app',
  'interseguranca.app',
  'receita-federal-cpf.com',
  'correios-importa.com/taxa',
  'caixa-atualizacao.com',
  'mercadolivre.com.br.entrega.app',
])('warns about the bait address %s without https', (url) => {
  const [found] = analyzeUrlsInText(`Acesse ${url} agora`);
  expect(found?.riskPoints ?? 0).toBeGreaterThanOrEqual(35);
});

it('does not cut a longer word into an address', () => {
  expect(analyzeUrlsInText('Cheguei.Depois te ligo, ok.appear')).toEqual([]);
});

it.each([
  'nubnak.com.br', 'nubamk.com', 'amaz0n-br.com', 'amazon-entregas.com', 'c0rreios.com', '1tau.com.br', 'whatsap.com.br',
  'http://santander.com.br@exemplo.ru/login',
])('notices the disguised address %s', (url) => {
  expect(analyzeUrl(url).riskPoints).toBeGreaterThanOrEqual(45);
});

it.each([
  'https://www.amazon.com.br/dp/1', 'https://portalamazonia.com', 'https://www.correio24horas.com.br', 'https://correio.com.br',
  'https://g1.globo.com/x', 'https://music.amazon.com.br', 'https://nubank.com.br', 'https://loja3.com.br', 'https://www.santanense.com.br',
])('does not take %s for a disguise', (url) => {
  expect(analyzeUrl(url).riskPoints).toBe(0);
});

it('checks a link even when an e-mail with the same address comes first', () => {
  expect(extractUrls('Fale com contato@premio-pix.com e acesse premio-pix.com hoje')).toEqual(['premio-pix.com']);
  expect(extractUrls('Fale com contato@premio-pix.com')).toEqual([]);
});
