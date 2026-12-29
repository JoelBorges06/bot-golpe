import { expect, it } from 'vitest';
import { analyzeUrl, analyzeUrlsInText } from '../src/core/urlAnalyzer.js';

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
