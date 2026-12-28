import type { HeuristicRule } from './index.js';

export const paymentPixPressure: HeuristicRule = {
  code: 'payment_pix_pressure',
  category: 'payment',
  severity: 'high',
  weight: 32,
  title: 'Pedido de pagamento ou Pix',
  explanation: 'Há pedido de pagamento, taxa ou Pix para resolver um problema ou liberar algo. Órgãos públicos e bancos não cobram taxa de desbloqueio por mensagem.',
  patterns: [
    /\b(taxa\s+de\s+(liberacao|desbloqueio|emissao|regularizacao|despacho|entrega|verificacao|cadastro|imposto))\b/,
    /\b(pague|pagar|pagamento|regularize|quite)\b.{0,35}\b(pix|boleto|taxa|transferencia|tarifa|imposto|agora|hoje|imediato)\b/,
    /\b(faca\s+um\s+pix|faz\s+um\s+pix|envie\s+um\s+pix|manda\s+um\s+pix|chave\s+pix|pix\s+de\s+teste|pix\s+para\s+desbloquear|pix\s+para\s+confirmar)\b/,
    /\b(codigo\s+de\s+barras|copia\s+e\s+cola)\b/,
  ],
};
