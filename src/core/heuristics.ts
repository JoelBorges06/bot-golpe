import { findCombinedClues } from './combinedClues.js';
import type { RiskSignal, SignalSeverity, UrlFinding } from './types.js';
import { HEURISTIC_RULES } from './rules/index.js';

function normalizeForMatch(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\p{Cf}]/gu, '')
    .replace(/\s+/g, ' ');
}

// Remove only the specific advice, preserving any subsequent request in the same message.
function withoutSafetyAdvice(text: string): string {
  return text
    .replace(/\b(nao|nunca|jamais) (informe|envie|forneca|compartilhe|passe) (?:(?:seus?|suas?) )?(cpf|senhas|codigos|documentos|dados bancarios|dados pessoais)\b/g, ' ')
    .replace(/\b(?:nao|nunca|jamais) (?:forneca|envie|divulgue)(?: ou compartilhe)? (?:sua )?senha de acesso\b/g, ' ')
    .replace(/\b(?:nunca|nao|jamais) (?:envie|mande|informe|passe|repasse|compartilhe|forneca|digite|confirme|encaminhe) (?:(?:o|a|seu|sua|o seu|a sua) )?(?:senha(?: do cartao| de acesso| eletronica)?|codigo(?: de verificacao| do whatsapp| sms| de 6 digitos| que chegou)?|token|cvv|pin|tela)\b/g, ' ')
    .replace(/\b(?:nunca|nao|jamais) (?:instale|baixe|abra) (?:(?:o|um) )?(?:anydesk|teamviewer|rustdesk|app|aplicativo|apk)\b/g, ' ')
    .replace(/\babra (?:o |seu )?(?:app|aplicativo) oficial\b/g, ' ')
    // A one-time code that arrives with its own warning is the real thing, not a request for it
    .replace(/^(?:[\w .:<#>-]{0,25})?(?:seu )?codigo (?:de (?:verificacao|confirmacao|acesso|seguranca)|do whatsapp)(?: \w+)? ?(?:e|:)? ?[\d -]{4,9}\. ?(?:nao|nunca) (?:o )?(?:compartilhe|informe|passe)[\w ]{0,60}\.?$/, ' ');
}

// Scope exceptions to navigation steps and completed delivery updates. Never
// discard a whole message just because it mentions an official service.
function withoutRoutineSteps(text: string, urls: UrlFinding[]): string {
  if (urls.some(url => !url.isOfficial) ||
      /\b(https?|www|link|aqui|whatsapp|sms|chat|responda|envie|mande|passe|compartilhe|encaminhe|pix|taxa|pague|pagamento|urgente|instale|baixe|apk|autorize|confirme|regularize|acesse|clique aqui|clique no link)\b/.test(text)) {
    return text;
  }
  return text
    .replace(/^abra o (?:app|aplicativo)(?: e (?:clique|toque) em|, selecione a opcao) ["“]?entrar(?: com gov\.br)?["”]?(?:(?:\. | e )(?:informe|insira) (?:o|seu) cpf e (?:a )?senha(?: cadastrados?)? (?:do|no|da conta) gov\.br)?[.!]?$/, ' ')
    .replace(/\bentre no meu inss[ *●:.-]{1,8}informe (?:seu |o )?cpf e senha(?=$|[ *●:.-]{1,8}(?:clique em|siga para|consulte|selecione)\b|[.!]$)/g, ' ')
    .replace(/\babra o (?:aplicativo|app) ["“]?meu inss["”]?[ .:*-]{1,8}informe (?:o |seu )?cpf e (?:va|clique) em ["“]?continuar["”]?,? (?:depois,? )?digite sua senha e (?:va|clique) em ["“]?entrar["”]?(?=$|[.!]$)/g, ' ')
    .replace(/\bprova de vida (?:agora )?e (?:feita )?automatica(?:mente)?\b/g, ' ')
    .replace(/\babra o (?:aplicativo|app) ["“]?meu inss["”]?(?=$|[.:]| no celular\b| e entre\b)/g, ' ')
    .replace(/\b(pedido|encomenda|pacote) foi retid[oa] pela alfandega\b(?=.{0,95}\b(atualizacao positiva|reembolso (?:foi )?processado|estorno realizado)\b)/g, ' ')
    .replace(/\b(encomenda|pedido|pacote) ja passou pela analise da receita federal e foi liberad[oa]\b/g, ' ');
}

export function runHeuristicAnalysis(text: string, urlFindings: UrlFinding[]): RiskSignal[] {
  const normalized = normalizeForMatch(text);
  // Remove only negated payment instructions, not the next sentence or clause.
  const payments = normalized
    .replace(/\b(?:nao|nunca|jamais|nem) (?:solicita(?:mos)?|exige|cobramos|pede) (?:qualquer (?:tipo de )?)?(?:pagamento|deposito|transferencia|taxa)s?\b/g, ' ')
    .replace(/\b(?:nao|nunca|jamais|nem) (?:pague|faca|envie|transfira) (?:(?:um|uma|o|a|qualquer|nenhuma?) )?(?:pix|boleto|taxa|tarifa|deposito|transferencia)s?\b/g, ' ');
  const routineFiltered = withoutRoutineSteps(normalized, urlFindings);
  const requests = withoutSafetyAdvice(routineFiltered);
  const signals: RiskSignal[] = [];
  // A self-contained playback notice has no payment destination. Keep a
  // visible caution, but never reduce a warning with a URL or extra steps.
  const playbackNotice = urlFindings.length === 0 &&
    /^(?:sua )?(?:conta|assinatura) (?:esta|foi) suspensa[.!] atualize (?:(?:suas |as )?informacoes|(?:seus |os )?dados) de pagamento para continuar (?:assistindo|ouvindo)(?: (?:a|ao) [a-z]{2,20})?[.!]?$/.test(normalized.trim());

  for (const rule of HEURISTIC_RULES) {
    if (rule.code === 'urgency_threat' && playbackNotice) {
      signals.push({
        code: 'subscription_billing_notice',
        category: 'payment',
        severity: 'low',
        weight: 15,
        title: 'Aviso de pagamento da assinatura',
        explanation: 'Confira a cobrança no aplicativo que você já utiliza. Não envie os dados do cartão por mensagem.',
        source: 'local',
      });
      continue;
    }
    let input = normalized;
    if (rule.code === 'payment_pix_pressure' || rule.code === 'advance_fee_release') input = payments;
    if (rule.category === 'credentials' || rule.code === 'remote_access_app') input = requests;
    if (rule.category === 'government' || rule.code === 'fake_delivery') input = routineFiltered;
    if (rule.patterns.some((regex) => regex.test(input))) {
      signals.push({
        code: rule.code,
        category: rule.category,
        severity: rule.severity,
        weight: rule.weight,
        title: rule.title,
        explanation: rule.explanation,
        source: 'local',
      });
    }
  }

  // Count the more specific code request only once.
  if (signals.some(s => s.code === 'verification_code_request')) {
    const generic = signals.findIndex(s => s.code === 'ask_credentials_or_code');
    if (generic !== -1) signals.splice(generic, 1);
  }

  // Convert URL findings into readable risk signals
  for (const url of urlFindings) {
    if (url.isOfficial) continue;

    if (url.riskPoints > 0) {
      const severity: SignalSeverity =
        url.riskPoints >= 35 ? 'high' : url.riskPoints >= 20 ? 'medium' : 'low';

      signals.push({
        code: `suspicious_url_${url.hostname}`,
        category: 'link',
        severity,
        weight: Math.min(url.riskPoints, 50),
        title: `Endereço eletrônico suspeito (${url.hostname})`,
        explanation: url.reasons[0] ?? 'O link enviado não parece pertencer ao canal oficial.',
        source: 'url',
      });

      // Add a second distinct reason when available (max 2 per URL for clarity)
      if (url.reasons[1]) {
        signals.push({
          code: `suspicious_url_detail_${url.hostname}`,
          category: 'link',
          severity: 'medium',
          weight: 12,
          title: 'Outro sinal no endereço do link',
          explanation: url.reasons[1],
          source: 'url',
        });
      }
    }
  }

  // Check if message has excessive uppercase shouting (common in panic messages)
  const letters = text.replace(/[^a-zA-ZÀ-ÿ]/g, '');
  if (letters.length >= 25) {
    const upperCount = letters.replace(/[^A-ZÀ-Ý]/g, '').length;
    if (upperCount / letters.length >= 0.72) {
      signals.push({
        code: 'excessive_caps',
        category: 'urgency',
        severity: 'low',
        weight: 8,
        title: 'Texto todo em letras maiúsculas',
        explanation: 'Mensagens de golpe costumam usar muitas letras maiúsculas para assustar ou chamar atenção urgente.',
        source: 'local',
      });
    }
  }

  // Only when nothing else reached the caution level, so known scams keep their score
  if (signals.reduce((total, signal) => total + signal.weight, 0) < 20) {
    const combined = findCombinedClues(requests);
    if (combined) signals.push(combined);
  }

  return signals;
}

export function isGreetingOrHelp(text: string): boolean {
  const cleaned = normalizeForMatch(text).trim().replace(/[!?.,;:]+$/g, '');
  if (!cleaned) return false;
  if (cleaned.length > 45) return false;

  const exactGreetings = new Set([
    'oi',
    'ola',
    'bom dia',
    'boa tarde',
    'boa noite',
    'tudo bem',
    'ajuda',
    'help',
    'menu',
    'inicio',
    'comecar',
    'como funciona',
    'o que voce faz',
    'quem e voce',
    'e golpe',
    'teste',
    'obrigado',
    'obrigada',
    'valeu',
  ]);

  return exactGreetings.has(cleaned);
}

export function isThankYouOnly(text: string): boolean {
  const cleaned = normalizeForMatch(text).trim().replace(/[!?.,;:]+$/g, '');
  return ['obrigado', 'obrigada', 'muito obrigado', 'muito obrigada', 'valeu', 'deus abencoe'].includes(cleaned);
}
