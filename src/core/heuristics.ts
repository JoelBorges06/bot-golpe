import type { RiskSignal, SignalCategory, SignalSeverity, UrlFinding } from './types.js';

interface HeuristicRule {
  code: string;
  category: SignalCategory;
  severity: SignalSeverity;
  weight: number;
  title: string;
  explanation: string;
  patterns: RegExp[];
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const HEURISTIC_RULES: HeuristicRule[] = [
  {
    code: 'urgency_threat',
    category: 'urgency',
    severity: 'high',
    weight: 28,
    title: 'Pressão e ameaça de bloqueio',
    explanation: 'A mensagem tenta causar medo ou pressa para fazer você agir sem pensar.',
    patterns: [
      /\b(bloquead[oa]|suspens[oa]|cancelad[oa]|inativad[oa]|irregular)\b.{0,35}\b(cpf|conta|cartao|beneficio|acesso|chave|pix|numero)\b/,
      /\b(cpf|conta|cartao|beneficio|acesso|chave|pix|cnh)\b.{0,35}\b(sera|vai ser|sera|esta|foi|ficara)\b.{0,25}\b(bloquead[oa]|suspens[oa]|cancelad[oa]|inativad[oa]|negativad[oa]|irregular)\b/,
      /\b(ultimo\s+aviso|ultimo\s+prazo|prazo\s+final|acao\s+imediata|evite\s+o?\s*bloqueio|evitar\s+bloqueio|penhora|processo\s+judicial|mandado|negativacao\s+imediata|multa\s+diaria)\b/,
    ],
  },
  {
    code: 'urgency_time',
    category: 'urgency',
    severity: 'medium',
    weight: 18,
    title: 'Prazo muito curto para resolver',
    explanation: 'Golpistas costumam dizer que você tem poucas horas ou até hoje para não dar tempo de confirmar com a família ou o banco.',
    patterns: [
      /\b(ate\s+hoje|hoje\s+mesmo|agora\s+mesmo|imediatamente|urgente|em\s+\d+\s*(hora|horas|minuto|minutos)|24\s*h|24\s*horas|12\s*horas|antes\s+das\s+\d{1,2}h|no\s+prazo\s+de\s+24)\b/,
    ],
  },
  {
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
  },
  {
    code: 'ask_credentials_or_code',
    category: 'credentials',
    severity: 'high',
    weight: 40,
    title: 'Pedido de senha, código ou dados do cartão',
    explanation: 'Nenhuma empresa ou banco sério pede sua senha, código de 6 dígitos (SMS/WhatsApp), número completo do cartão ou CVV.',
    patterns: [
      /\b(envie|mande|informe|digite|confirme|passe|forneca)\b.{0,35}\b(senha|codigo|token|cvv|cartao|cpf|dados\s+bancarios|agencia|conta\s+corrente|biometria)\b/,
      /\b(codigo\s+de\s+6\s+digitos|codigo\s+do\s+whatsapp|codigo\s+sms|codigo\s+de\s+verificacao|codigo\s+que\s+chegou|senha\s+do\s+cartao|senha\s+de\s+acesso|senha\s+eletronica|tres\s+digitos|foto\s+do\s+cartao|foto\s+do\s+rg)\b/,
    ],
  },
  {
    code: 'remote_access_app',
    category: 'social_engineering',
    severity: 'high',
    weight: 42,
    title: 'Pedido para instalar aplicativo ou dar acesso ao celular',
    explanation: 'Instalar aplicativos desconhecidos ou compartilhar a tela permite que o golpista controle seu celular e acesse seu banco.',
    patterns: [
      /\b(instale|baixe|abra)\b.{0,35}\b(aplicativo|app|anydesk|teamviewer|rustdesk|suporte\s+remoto|acesso\s+remoto|modulos?\s+de\s+seguranca|atualizacao\s+de\s+seguranca|apk)\b/,
      /\b(compartilhe?\s+a\s+tela|espelhamento|ligacao\s+de\s+video.{0,20}banco|acesso\s+remoto)\b/,
    ],
  },
  {
    code: 'fake_relative_new_number',
    category: 'social_engineering',
    severity: 'high',
    weight: 32,
    title: 'Possível golpe do "novo número" / falso parente',
    explanation: 'Golpistas se passam por filho, neto ou parente dizendo que trocaram de número e logo depois pedem dinheiro emprestado ou pagamento urgente.',
    patterns: [
      /\b(oi|ola)\s*(mae|pai|vo|vovo|tia|tio|filho|filha)\b.{0,60}\b(numero\s+novo|troquei\s+de\s+numero|mudei\s+de\s+numero|chip\s+novo|salva\s+ai|agenda|quebrou)\b/,
      /\b(numero\s+novo|troquei\s+de\s+numero|mudei\s+de\s+numero)\b.{0,60}\b(preciso|consegue|paga|pix|empresta|boleto|ajuda|emergencia|banco)\b/,
      /\b(to\s+sem\s+limite|meu\s+app\s+bloqueou|meu\s+banco\s+deu\s+erro|depois\s+te\s+devolvo|te\s+pago\s+amanha)\b/,
    ],
  },
  {
    code: 'fake_bank_central',
    category: 'impersonation',
    severity: 'high',
    weight: 35,
    title: 'Possível golpe da falsa central de banco',
    explanation: 'Criminosos fingem ser funcionários de segurança do banco para assustar com compras falsas ou pedir que você entregue seu cartão a um motoboy.',
    patterns: [
      /\b(central\s+de\s+seguranca|setor\s+de\s+fraude|departamento\s+antifraude|gerente\s+do\s+banco|suporte\s+do\s+banco)\b/,
      /\b(compra\s+(suspeita|nao\s+reconhecida|aprovada)|transacao\s+suspeita|clonad[oa]|invasao\s+na\s+conta|tentativa\s+de\s+golpe\s+na\s+sua\s+conta)\b/,
      /\b(motoboy|portador|mensageiro|retirar\s+o\s+cartao|recolher\s+o\s+cartao|corte\s+o\s+cartao|nao\s+corte\s+o\s+chip)\b/,
    ],
  },
  {
    code: 'fake_prize_money',
    category: 'prize',
    severity: 'high',
    weight: 30,
    title: 'Promessa de dinheiro fácil, prêmio ou saque liberado',
    explanation: 'Promessas de prêmios, indenizações, dinheiro esquecido ou lucro garantido costumam ser isca para roubar dados ou cobrar taxas falsas.',
    patterns: [
      /\b(voce\s+(foi\s+selecionad[oa]|ganhou|tem\s+direito|foi\s+contemplad[oa])|parabens\s+voce|resgate\s+(seu|o)\s+(premio|valor|dinheiro|bonus|saque))\b/,
      /\b(dinheiro\s+esquecido|valores?\s+a\s+receber|indenizacao\s+(liberada|disponivel)|saque\s+liberado|fgts\s+liberado|emprestimo\s+aprovado\s+sem\s+consulta|renda\s+extra\s+facil|ganhe\s+r\$\s*\d+)\b/,
    ],
  },
  {
    code: 'fake_delivery',
    category: 'delivery',
    severity: 'medium',
    weight: 26,
    title: 'Aviso suspeito de encomenda retida ou taxa de entrega',
    explanation: 'Mensagens dizendo que um pacote está retido na alfândega ou pedindo taxa para entregar são um golpe muito comum.',
    patterns: [
      /\b(encomenda|pacote|objeto|entrega|pedido)\b.{0,35}\b(retid[oa]|taxa|tributad[oa]|alfandega|despacho|liberacao|pendente|erro\s+no\s+endereco|atualizar\s+endereco)\b/,
      /\b(correios)\b.{0,40}\b(taxa|pix|regulariz|clique|link|retid|liberacao|pagar)\b/,
    ],
  },
  {
    code: 'gov_cpf_inss_lure',
    category: 'government',
    severity: 'medium',
    weight: 24,
    title: 'Assunto sensível envolvendo CPF, INSS ou governo',
    explanation: 'Golpistas usam o nome da Receita Federal, do INSS ou do Gov.br para ganhar confiança. Esses órgãos não resolvem pendências por links recebidos no WhatsApp.',
    patterns: [
      /\b(receita\s+federal|gov\.?br|inss|prova\s+de\s+vida|malha\s+fina|restituicao|detran|cnh\s+suspensa|divida\s+ativa|cpf\s+(pendente|irregular|suspenso|bloqueado|cancelado))\b/,
    ],
  },
  {
    code: 'click_link_call_to_action',
    category: 'link',
    severity: 'medium',
    weight: 16,
    title: 'Convite para clicar em link ou regularizar fora do app oficial',
    explanation: 'É mais seguro nunca clicar em links recebidos por mensagem inesperada. Abra o aplicativo oficial diretamente no seu celular.',
    patterns: [
      /\b(clique\s+(aqui|no\s+link|abaixo)|acesse\s+(o\s+link|aqui|agora|ja)|confira\s+no\s+link|atualize\s+seus\s+dados|recadastre|regularize\s+(agora|ja|aqui))\b/,
    ],
  },
  {
    code: 'secrecy_isolation',
    category: 'social_engineering',
    severity: 'high',
    weight: 26,
    title: 'Pedido para manter segredo ou não contar a ninguém',
    explanation: 'Quando alguém pede para você não desligar, não contar para a família ou resolver sozinho, é um forte sinal de golpe.',
    patterns: [
      /\b(nao\s+(conte|fale|avise|comente|desligue)|mantenha\s+sigilo|em\s+sigilo|nao\s+diga\s+a\s+ninguem|apenas\s+entre\s+nos|resolva\s+agora\s+sem\s+falar)\b/,
    ],
  },
];

export function runHeuristicAnalysis(text: string, urlFindings: UrlFinding[]): RiskSignal[] {
  const normalized = normalizeForMatch(text);
  const signals: RiskSignal[] = [];

  for (const rule of HEURISTIC_RULES) {
    if (rule.patterns.some((regex) => regex.test(normalized))) {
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
