import type { AnalysisResult, RiskLevel } from './types.js';

const RISK_HEADER: Record<RiskLevel, string> = {
  high: '🚨 *ALERTA: POSSÍVEL GOLPE!*',
  medium: '⚠️ *ATENÇÃO: DESCONFIE*',
  low: '🔎 *NÃO VI SINAIS FORTES, MAS CONFIRME*',
  unknown: 'ℹ️ *NÃO CONSEGUI ANALISAR*',
};

const INCOMPLETE_HEADER = '⚠️ *ANÁLISE INCOMPLETA: ESPERE ANTES DE AGIR*';

export function formatWelcomeMessage(): string {
  return [
    'Olá! Eu sou o *É Golpe?* 🛡️',
    '',
    'Estou aqui para ajudar você a identificar mensagens, links ou fotos suspeitas.',
    '',
    '*Como usar:*',
    '• Encaminhe a mensagem suspeita aqui',
    '• Envie uma foto / print da tela',
    '• Envie um áudio que você recebeu',
    '• Cole um link, Pix Copia e Cola ou código de boleto',
    '',
    '🆘 *Já clicou, pagou ou passou algum dado?* É só me contar aqui (ex.: "já fiz o Pix") que eu te passo o passo a passo com calma!',
    '',
    '📲 *Dicas de proteção:* responda *ALERTAS* para receber dicas contra golpes, *DICA* para ver a de hoje ou *FAMILIAR* para montar um aviso para sua família.',
    '',
    '🔒 *Sua segurança:* Eu *nunca* vou pedir sua senha, CPF, código SMS ou dados bancários.',
    'Uma IA do Google pode ler o que você enviar. Não mande fotos de documentos.',
    'Pode mandar o que você recebeu que eu te explico com calma!',
  ].join('\n');
}

export function formatThankYouMessage(): string {
  return [
    'Por nada! 😊 Fico feliz em ajudar.',
    '',
    'Sempre que receber uma mensagem, link ou ligação estranha, pode me mandar antes de clicar ou pagar.',
    'Na dúvida, pergunte também para um familiar de confiança.',
  ].join('\n');
}

export function formatUnsupportedMessage(): string {
  return [
    'ℹ️ Por enquanto consigo analisar *mensagens de texto*, *links*, *Pix Copia e Cola*, *boletos*, *fotos/prints* e *áudios* (quando a IA estiver ativada).',
    '',
    'Se recebeu um *arquivo* (como PDF ou APK) de quem não conhece, *não abra*.',
    '',
    'Se foi um vídeo, arquivo ou figurinha suspeita, pode escrever aqui em poucas palavras o que disseram (ou mandar um print da conversa) que eu te ajudo a verificar!',
    '',
    '🔒 Lembre-se: nunca envie sua senha, código SMS ou dados bancários.',
  ].join('\n');
}

export function formatMediaFailureMessage(): string {
  return [
    '⚠️ Não consegui abrir a foto ou o áudio que você mandou.',
    '',
    'Envie de novo ou escreva em poucas palavras o que a mensagem pede.',
    '',
    'Enquanto isso, *não pague, não clique e não passe nenhum dado*. Se tiver pressa, ligue para um familiar de confiança.',
  ].join('\n');
}

export function formatTechnicalFailureMessage(): string {
  return [
    '⚠️ Tive um problema e não consegui verificar a sua mensagem.',
    '',
    'Envie de novo daqui a alguns minutos. Até lá, *não pague, não clique e não passe nenhum dado*.',
    '',
    'Se já pagou ou passou algum dado, ligue agora para o número atrás do seu cartão.',
  ].join('\n');
}

export function formatTooManyMessages(): string {
  return 'Recebi muitas mensagens seguidas. Espere um minutinho e mande de novo só a mensagem que você quer verificar. Até lá, não pague e não clique.';
}

function formatBrl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatFamilyShareMessage(result: AnalysisResult): string {
  const label =
    result.riskLevel === 'high'
      ? 'ALERTA DE POSSÍVEL GOLPE'
      : result.riskLevel === 'medium'
        ? 'ATENÇÃO / DESCONFIE'
        : 'CONFERIR ANTES DE AGIR';

  const topSignals = result.signals.slice(0, 2).map((s) => `• ${s.title}`);
  const lines = [
    'Oi! Recebi uma mensagem/ligação e passei no assistente *É Golpe?* antes de fazer qualquer coisa.',
    result.incomplete && result.riskLevel === 'unknown'
      ? 'Resultado: *ANÁLISE INCOMPLETA*.'
      : `Resultado: *${label}* (nível ${result.score}/100).`,
    result.summary,
  ];
  if (topSignals.length > 0) {
    lines.push('Principais sinais:');
    lines.push(...topSignals);
  }
  lines.push('Você pode me ajudar a conferir se é verdadeiro?');
  return lines.join('\n');
}

export function formatAnalysisMessage(result: AnalysisResult): string {
  const lines: string[] = [];

  const inconclusive = result.incomplete && result.riskLevel === 'unknown';
  lines.push(inconclusive ? INCOMPLETE_HEADER : RISK_HEADER[result.riskLevel]);
  lines.push('');
  lines.push(result.summary);

  if (result.incomplete && !inconclusive) {
    lines.push('');
    lines.push('ℹ️ *Análise incompleta:* uma parte da verificação falhou agora. Pode haver outros sinais de golpe que eu não vi.');
  }

  if (result.privacyAlert) {
    lines.push('');
    lines.push(`🔒 *Cuidado com seus dados:* ${result.privacyAlert}`);
  }

  if (result.audioTranscription) {
    lines.push('');
    lines.push(`🎙️ *Resumo do que ouvi no áudio:* "${result.audioTranscription.slice(0, 280)}"`);
  }

  if (result.payments.length > 0) {
    lines.push('');
    lines.push('*Detalhes do pagamento encontrado:*');
    for (const p of result.payments) {
      if (p.kind === 'pix_copia_e_cola') {
        const parts: string[] = [];
        if (p.recipientName) parts.push(`Recebedor: *${p.recipientName}*`);
        if (p.recipientCity) parts.push(`Cidade: ${p.recipientCity}`);
        if (typeof p.amount === 'number') parts.push(`Valor: *${formatBrl(p.amount)}*`);
        if (p.pixKeyHint) parts.push(`Tipo: ${p.pixKeyHint}`);
        lines.push(`💸 *Pix Copia e Cola:* ${parts.length > 0 ? parts.join(' | ') : 'código identificado'}.`);
      } else {
        const parts: string[] = [];
        if (p.bankName) parts.push(`Banco: *${p.bankName}*`);
        else if (p.bankCode) parts.push(`Código do banco: ${p.bankCode}`);
        if (typeof p.amount === 'number') parts.push(`Valor: *${formatBrl(p.amount)}*`);
        lines.push(`📄 *Boleto:* ${parts.length > 0 ? parts.join(' | ') : 'linha digitável identificada'}.`);
      }
    }
  }

  if (result.signals.length > 0) {
    lines.push('');
    lines.push('*O que me chamou atenção:*');
    for (const signal of result.signals.slice(0, 4)) {
      lines.push(`• *${signal.title}:* ${signal.explanation}`);
    }
  }

  if (result.recommendedActions.length > 0) {
    lines.push('');
    lines.push('*O que fazer agora:*');
    for (const action of result.recommendedActions.slice(0, 3)) {
      lines.push(`✅ ${action}`);
    }
  }

  if (result.officialChannels.length > 0) {
    lines.push('');
    lines.push('*Como confirmar com segurança:*');
    for (const channel of result.officialChannels.slice(0, 2)) {
      const phonePart = channel.phone ? ` Tel.: ${channel.phone}.` : '';
      lines.push(`🏛️ *${channel.name}:* ${channel.guidance}${phonePart}`);
    }
  }

  lines.push('');
  lines.push('🔒 *Lembrete:* Nunca informe senhas, código SMS, nem faça Pix para "desbloquear" conta. Se ainda tiver dúvida, peça ajuda a um familiar de confiança.');

  return lines.join('\n');
}
