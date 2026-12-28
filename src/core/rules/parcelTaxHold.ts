import type { HeuristicRule } from './index.js';

export const parcelTaxHold: HeuristicRule = {
  code: 'parcel_tax_hold',
  category: 'delivery',
  severity: 'medium',
  weight: 30,
  title: 'Pendência fiscal usada para impedir o envio',
  explanation: 'Consulte a entrega pelo aplicativo da loja ou da transportadora antes de pagar ou fornecer dados.',
  patterns: [
    /\b(pendencia|irregularidade|restricao) fiscal\b.{0,65}\b(impede|impedindo|bloqueia|bloqueando|liberar|suspende|suspendendo|reter)\b.{0,22}\b(envio|entrega|despacho|pedido|pacote|encomenda)\b/,
    /\b(envio|entrega|pedido|pacote|encomenda)\b.{0,30}\b(bloquead[oa]|retid[oa]|suspens[oa])\b.{0,25}\bpendencia fiscal\b/,
  ],
};
