import type { HeuristicRule } from './index.js';

export const fakeDelivery: HeuristicRule = {
  code: 'fake_delivery',
  category: 'delivery',
  severity: 'medium',
  weight: 26,
  title: 'Aviso suspeito de encomenda retida ou taxa de entrega',
  explanation: 'Mensagens dizendo que um pacote está retido na alfândega ou pedindo taxa para entregar são um golpe muito comum.',
  patterns: [
    /\b(encomenda|pacote|objeto|entrega|pedido)\b.{0,35}\b(retid[oa]|taxa|taxad[oa]|tributad[oa]|alfandega|despacho|liberacao|pendente|erro\s+no\s+endereco|atualizar\s+endereco)\b/,
    /\b(correios)\b.{0,40}\b(taxa|pix|regulariz|clique|link|retid|liberacao|pagar)\b/,
  ],
};
