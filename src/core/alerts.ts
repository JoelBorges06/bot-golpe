export interface ScamAlert {
  id: string;
  title: string;
  shortWarning: string;
  howToProtect: string;
}

export const WEEKLY_SCAM_ALERTS: ScamAlert[] = [
  {
    id: 'cpf-bloqueado',
    title: 'Falso aviso de CPF bloqueado',
    shortWarning:
      'Golpistas mandam SMS ou WhatsApp dizendo que seu CPF será bloqueado hoje e cobram uma taxa por Pix.',
    howToProtect:
      'A Receita Federal não envia links nem pede Pix por mensagem. Consulte sempre pelo app oficial Gov.br (.gov.br).',
  },
  {
    id: 'novo-numero-parente',
    title: 'Golpe do "troquei de número"',
    shortWarning:
      'Alguém usa a foto de um filho ou neto dizendo que mudou de celular e pede dinheiro urgente.',
    howToProtect:
      'Antes de fazer qualquer Pix, *ligue para o número antigo* da pessoa ou faça uma chamada de vídeo para confirmar.',
  },
  {
    id: 'correios-taxa',
    title: 'Falsa taxa dos Correios',
    shortWarning:
      'Mensagens avisam que uma encomenda está presa na alfândega e pedem pagamento rápido em um site estranho.',
    howToProtect:
      'Confira o código de rastreamento somente no site ou aplicativo oficial *correios.com.br*.',
  },
  {
    id: 'falsa-central-banco',
    title: 'Falsa central de segurança do banco',
    shortWarning:
      'Ligam ou mandam mensagem falando de compra falsa e pedem código SMS, instalação de app ou entrega do cartão a motoboy.',
    howToProtect:
      'Desligue e ligue *você mesmo* para o telefone que está atrás do seu cartão. Bancos nunca mandam motoboy buscar cartão.',
  },
  {
    id: 'inss-prova-de-vida',
    title: 'Golpe do INSS / Prova de vida',
    shortWarning:
      'Prometem aumento, liberação de benefício ou ameaçam suspender aposentadoria se você não clicar em um link.',
    howToProtect:
      'Use apenas o aplicativo oficial *Meu INSS* ou ligue para *135*. Não passe senha nem foto de documento no WhatsApp.',
  },
];

export function formatAlertMessage(alert: ScamAlert): string {
  return [
    '🛡️ *ALERTA É GOLPE? — Dica de Proteção*',
    '',
    `*${alert.title}*`,
    alert.shortWarning,
    '',
    `✅ *Como se proteger:* ${alert.howToProtect}`,
    '',
    '📲 Compartilhe com um amigo ou familiar se achar útil!',
    '_(Para parar de receber alertas, responda PARAR.)_',
  ].join('\n');
}

export function formatAlertsOptInMessage(): string {
  return [
    '✅ *Alertas de proteção ativados!*',
    '',
    'De tempos em tempos vou enviar uma dica bem curtinha sobre os golpes mais comuns para ajudar você e sua família a ficarem atentos.',
    '',
    '• Quer ver a dica de hoje? Responda *DICA*',
    '• Quer parar de receber? Responda *PARAR* a qualquer momento.',
    '',
    '🔒 *Lembrete:* nunca vou pedir sua senha, CPF ou Pix.',
  ].join('\n');
}

export function formatAlertsOptOutMessage(): string {
  return [
    '👌 *Alertas desativados.*',
    '',
    'Não vou mais enviar avisos automáticos para você.',
    'Mas pode continuar me encaminhando mensagens, links, áudios ou prints suspeitos sempre que precisar!',
    '',
    '_(Se quiser ativar novamente no futuro, é só escrever *ALERTAS*.)_',
  ].join('\n');
}

export function formatFamilyGuideMessage(): string {
  return [
    '👨‍👩‍👧 *Rede de Apoio Familiar*',
    '',
    'Sempre que receber uma mensagem estranha, você pode *encaminhar o resultado* que eu te envio para um filho, neto ou amigo de confiança antes de clicar ou pagar.',
    '',
    'Você também pode encaminhar este cartão para sua família salvar o meu contato:',
    '',
    '_"Oi! Salvei o assistente *É Golpe?* no WhatsApp para me ajudar a conferir mensagens, links e pedidos de Pix suspeitos antes de agir. Ele nunca pede senha nem dados bancários!"_',
  ].join('\n');
}

export function getTipOfDay(date = new Date()): ScamAlert {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const index = Math.abs(dayOfYear) % WEEKLY_SCAM_ALERTS.length;
  return WEEKLY_SCAM_ALERTS[index] ?? WEEKLY_SCAM_ALERTS[0]!;
}
