import type { RiskSignal } from './types.js';

/**
 * Each clue alone is common in honest messages. Three different ones together
 * are not, so this catches scams whose wording no specific rule knows.
 */
const CLUES: Array<{ label: string; pattern: RegExp }> = [
  {
    label: 'alguém que se apresenta em nome de empresa ou autoridade',
    pattern:
      /\b(?:aqui e|sou|falo|somos) (?:o |a )?(?!(?:entregador|carteiro|dentista|vizinh[oa]|porteiro|dono|dona|net[oa]|filh[oa]|amig[oa]) )(?:\w+ )?(?:d[aeo]s?(?! (?:\d+|oficina|padaria|farmacia|escola|igreja|clinica|salao|mercado|loja|acougue|portaria)\b)|assistente|gerente|advogad[oa]|medic[oa]|soldado|engenheir[oa])\b|\bnoss[oa] (?:especialista|atendente|gerente|equipe|central|tecnico)\b/,
  },
  {
    label: 'pagamento',
    pattern:
      /\b(?:pague|pagar|pagando|cobramos|adiantad\w*|antecipad\w*|deposite|transfira|transfere|pix|taxa|custas|honorarios|quitar|quite|cobrando)\b|\b\d[\d.]* ?(?:reais|mil)\b|r\$/,
  },
  {
    label: 'pedido de dados pessoais',
    pattern:
      /(?<!nao |nunca )\b(?:informe|mande|envie|confirme|passe|preciso|tenha|digite|fale|diga|assinar com|com seu)\b.{0,45}\b(?:cpf|biometria|selfie|senha|cartao|conta|dados|token|foto|documento)\b/,
  },
  {
    label: 'vantagem boa demais',
    pattern:
      /\b(?:ganh(?:ou|e|ar muito)|premiad\w+|premio|indenizacao|garantid\w+|oferta relampago|ultimas (?:unidades|vagas)|concorra|liber(?:ei|ado|ada)|desbloqueie|de graca|gratis|cura|testamento|heranca|ganhador\w*|devolucao|reembolso|reducao|seguro de vida|em seu nome|e receba|\d+% de desconto)\b/,
  },
  {
    label: 'pressa ou ameaça',
    pattern:
      /\b(?:agora|(?:so|ainda|ate|e|desconto) hoje|hoje (?:mesmo|por)|24 horas|ate as \d+h?|expirar?|cortar|evite|perde|cancelad[oa]|bloquead[oa]|violad[oa]|processo|urgente|multa|antes que|ultimo dia)\b/,
  },
  {
    label: 'ordem para clicar, baixar ou chamar',
    pattern:
      /\b(?:baixe|baixando|acesse|clique|clicar|link|ligue|qr code|basta|me cham\w+|por aqui|esta chave|nesta conta|neste numero|motoboy|repassar|nao conta(?:r)? (?:para|pra))\b/,
  },
];

export function findCombinedClues(normalizedText: string): RiskSignal | null {
  const found = CLUES.filter(({ pattern }) => pattern.test(normalizedText));
  if (found.length < 3) return null;
  return {
    code: 'combined_clues',
    category: 'social_engineering',
    severity: 'medium',
    weight: 24,
    title: 'Vários sinais juntos',
    explanation: `A mensagem junta ${found.map(({ label }) => label).join(', ')}. Separados são comuns, mas juntos pedem cuidado.`,
    source: 'local',
  };
}
