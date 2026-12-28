export type EmergencyType = 'paid' | 'clicked' | 'shared_secret' | 'installed_app' | 'general';

export interface EmergencyDetection {
  type: EmergencyType;
  label: string;
  steps: string[];
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const PAID_PATTERNS = [
  /\b(ja|eu)\s+(fiz|mandei|enviei|paguei|transferi|depositei)\b.{0,30}\b(pix|dinheiro|valor|boleto|taxa|transferencia|pagamento|cartao)\b/,
  /\b(cai\s+no\s+golpe|caí\s+no\s+golpe|fui\s+engana[do|da]|levei\s+um\s+golpe|me\s+roubaram|perdi\s+(o\s+)?dinheiro)\b/,
  /\b(paguei\s+e\s+agora|fiz\s+o\s+pix\s+e\s+agora|mandei\s+dinheiro\s+e\s+agora)\b/,
];

const SHARED_SECRET_PATTERNS = [
  /\b(ja|eu)\s+(passei|mandei|enviei|dei|informei|digitei)\b.{0,35}\b(senha|codigo|token|sms|cartao|cvv|dados|cpf|selfie|foto\s+do\s+documento)\b/,
  /\b(entreguei\s+(o\s+|meu\s+)?cartao|dei\s+meu\s+cartao.{0,20}motoboy)\b/,
];

const INSTALLED_APP_PATTERNS = [
  /\b(ja|eu)\s+(instalei|baixei|abri|compartilhei)\b.{0,35}\b(app|aplicativo|anydesk|teamviewer|apk|tela)\b/,
];

const CLICKED_PATTERNS = [
  /\b(ja|eu)\s+(cliquei|acessei|entrei|preenchi|cadastrei)\b.{0,35}\b(link|site|pagina|formulario|endereco)\b/,
  /\b(cliquei\s+sem\s+querer|entrei\s+no\s+link\s+suspeito|o\s+que\s+faco\s+agora\s+que\s+cliquei)\b/,
];

const GENERAL_HELP_PATTERNS = [
  /\b(acho\s+que\s+cai|sera\s+que\s+cai|fui\s+vitima|me\s+ajuda\s+cai|socorro\s+golpe)\b/,
];

export function detectEmergency(text: string): EmergencyDetection | null {
  const norm = normalize(text);

  if (PAID_PATTERNS.some((r) => r.test(norm))) {
    return {
      type: 'paid',
      label: 'Possível pagamento ou Pix já realizado',
      steps: [
        'Fale *imediatamente* com o seu banco pelo aplicativo oficial ou pelo número atrás do cartão e peça o *MED (Mecanismo Especial de Devolução)* do Pix.',
        'Guarde *prints* da conversa, do comprovante do Pix/boleto, do número e do link enviado — não apague ainda.',
        'Registre um *Boletim de Ocorrência (B.O.)* pela Delegacia Virtual do seu estado (o site sempre termina em .gov.br) ou procure uma delegacia com um familiar.',
        'Se alguém ligar oferecendo "ajuda para recuperar o dinheiro" mediante taxa, *desligue*: é um segundo golpe.',
      ],
    };
  }

  if (SHARED_SECRET_PATTERNS.some((r) => r.test(norm))) {
    return {
      type: 'shared_secret',
      label: 'Senha, código ou cartão já informado',
      steps: [
        'Troque *imediatamente* a senha do banco, do e-mail e do aplicativo afetado usando outro aparelho, se possível.',
        'Entre no app oficial do banco (ou ligue para o número atrás do cartão) e peça para *bloquear o cartão* e revisar compras recentes.',
        'Ative a *confirmação em duas etapas* no WhatsApp (Configurações → Conta → Confirmação em duas etapas).',
        'Avise um familiar de confiança e, se houver prejuízo ou uso indevido de documentos, registre um *Boletim de Ocorrência (B.O.)*.',
      ],
    };
  }

  if (INSTALLED_APP_PATTERNS.some((r) => r.test(norm))) {
    return {
      type: 'installed_app',
      label: 'Aplicativo suspeito instalado ou tela compartilhada',
      steps: [
        '*Desligue a internet (Wi-Fi e dados móveis)* do celular agora mesmo para impedir que continuem acessando o aparelho.',
        'Desinstale o aplicativo suspeito. Se não conseguir remover, peça ajuda a alguém de confiança ou a uma assistência técnica para formatar com segurança.',
        'Usando *outro celular ou computador*, troque as senhas do banco e do e-mail principal.',
        'Avise seu banco imediatamente pelo telefone oficial atrás do cartão para bloquear acessos suspeitos.',
      ],
    };
  }

  if (CLICKED_PATTERNS.some((r) => r.test(norm))) {
    return {
      type: 'clicked',
      label: 'Link suspeito clicado',
      steps: [
        'Feche a página imediatamente e *não preencha* nenhum dado, CPF, senha ou número de cartão.',
        'Se você *não digitou* nenhuma informação nem instalou nenhum aplicativo, o risco costuma ser bem menor.',
        'Se você chegou a *digitar alguma senha*, troque essa senha agora pelo site ou aplicativo oficial.',
        'Na dúvida, avise um familiar de confiança e fique atento às mensagens do seu banco nos próximos dias.',
      ],
    };
  }

  if (GENERAL_HELP_PATTERNS.some((r) => r.test(norm))) {
    return {
      type: 'general',
      label: 'Pedido de ajuda após possível golpe',
      steps: [
        'Respire fundo: você *não tem culpa* — esses golpes são feitos para enganar qualquer pessoa. O mais importante agora é agir rápido.',
        'Se fez Pix ou pagamento, fale *agora* com seu banco e peça o *MED (Mecanismo Especial de Devolução)*.',
        'Se informou senha, código ou cartão, troque as senhas e peça o bloqueio no app oficial do banco.',
        'Guarde os prints da conversa e registre um *Boletim de Ocorrência (B.O.)* na Delegacia Virtual do seu estado.',
      ],
    };
  }

  return null;
}

export function formatEmergencyMessage(detection: EmergencyDetection): string {
  const lines: string[] = [
    '🆘 *CALMA, VOU TE AJUDAR AGORA!*',
    '',
    `Entendi a situação: *${detection.label}*.`,
    'Não sinta vergonha — esses golpes são muito bem feitos e podem acontecer com qualquer pessoa. Vamos seguir estes passos com calma:',
    '',
    '*O que fazer agora:*',
  ];

  detection.steps.forEach((step, idx) => {
    lines.push(`${idx + 1}. ${step}`);
  });

  lines.push('');
  lines.push('📞 *Em caso de dúvida ou emergência:*');
  lines.push('• Fale com um familiar ou amigo de confiança agora mesmo.');
  lines.push('• Ligue para o número oficial *no verso do seu cartão*.');
  lines.push('• Emergência policial: *190* | Denúncia anônima: *181*.');
  lines.push('');
  lines.push('🔒 *Importante:* Eu *nunca* vou pedir sua senha, CPF, código SMS ou dinheiro para ajudar.');

  return lines.join('\n');
}
