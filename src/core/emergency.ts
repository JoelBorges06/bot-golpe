import { asksReaderForMoney } from './moneyRequest.js';

export type EmergencyType = 'unknown_loan' | 'stolen_card' | 'stolen_phone' | 'blackmail' | 'paid' | 'clicked' | 'shared_secret' | 'installed_app' | 'hacked_account' | 'general';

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

// The person says outright that a scam or theft already happened.
const RELATIVE = '(?:minha|meu) (?:mae|pai|marido|esposa|esposo|mulher|avo|vo|irma|irmao|filh[oa]|net[oa]|ti[oa]|sogr[oa]|vizinh[oa]|amig[oa])';
const VICTIM_PATTERNS = [
  /\bcomprei\b.{0,40}\b(?:era (?:fals[oa]|golpe|mentira)|nunca chegou)\b/,
  /\bme passaram a perna\b/,
  /\bpaguei\b.{0,30}\b(?:taxa|seguro|tarifa|cadastro)\b.{0,60}\b(?:nunca|nao)\b.{0,15}\b(?:caiu|liberaram|(?:chegou|recebi|veio) o (?:dinheiro|emprestimo|valor))\b/,
  /\b(?:comprei|paguei|mandei|fiz)\b.{0,50}\bera tudo (?:mentira|fals[oa]|golpe|armacao)\b/,
  /\bpassei (?:o|meu|o meu) cartao\b.{0,40}\b(?:cobraram|descontaram|tiraram|debitaram)\b(?! (?:certo|certinho|direitinho|o valor certo)\b)/,
  /^(?=.*\b(?:paguei|fiz (?:o |um )?pix)\b)(?=.*\bnao (?:entreg\w+|mandou|enviou)\b)(?=.*\bnao (?:responde\w*|atende\w*)\b)/,
  /\b(?:fiz|mandei|enviei)\b.{0,10}\bpix\b.{0,40}\b(?:achando|pensando) que era\b(?! \d)/,
  /\bperdi\b.{0,30}\b(?:num|em um|no|com o|com um) golpe\b/,
  /\bpix (?:que )?(?:eu )?(?:mandei|fiz|paguei)\b.{0,25}\b(?:golpista|golpe|bandido)\b/,
  new RegExp(`\\b${RELATIVE}\\b.{0,12}\\b(?:caiu|levou|sofreu)\\b (?:em |no |num )?(?:um )?golpe\\b`),
  new RegExp(`\\b${RELATIVE}\\b.{0,12}\\b(?:fez|pagou|mandou|transferiu|depositou|passou)\\b.{0,40}\\b(?:golpistas?|golpe|bandidos?)\\b`),
  /(?<!nao |nunca |quase )\b(?:cai|caimos)\s+(?:em|no|num|nesse|neste)\s+(?:um\s+)?golpe\b/,
  /\b(?:levei|sofri|tomei)\s+(?:um\s+)?golpe\b/,
  /(?<!nao |nunca )\bfui\s+(?:enganad[oa]|roubad[oa]|furtad[oa]|lesad[oa]|vitima)\b/,
  /\b(?:limparam|estouraram|esvaziaram)\b.{0,20}\b(?:minha|meu)\s+(?:conta|poupanca|cartao|limite)\b/,
  /(?<!nao |nunca )\bcai\s+na\s+(?:conversa|labia)\b/,
  /\bfizeram\s+(?:um\s+)?(?:emprestimos?|compras|pix|saques?)\b.{0,25}\b(?:minha|meu)\b/,
  /\b(?:tiraram|levaram|roubaram)\s+(?:todo\s+)?(?:o\s+)?meu\s+dinheiro\b/,
  /\bmeu\s+cartao\s+foi\s+(?:clonado|usado)\b/,
  /\bminha\s+conta\s+(?:esta|ta|foi|ficou)\s+(?:zerada|esvaziada|limpa)\b/,
  /\bbloquearam\s+(?:o\s+)?meu\s+acesso\b/,
  /\b(?:pegou|levou|roubou)\s+(?:o\s+)?meu\s+cartao\b/,
  /\b(?:me\s+(?:roubaram|enganaram)|perdi\s+(?:(?:o|meu|todo)\s+)*dinheiro)\b/,
  /\b(?:tiraram|sacaram|roubaram|levaram|sumiu|sumiram)\b.{0,30}\b(?:da|na)\s+minha\s+(?:conta|poupanca|aposentadoria)\b/,
];

const UNKNOWN_LOAN_PATTERNS = [
  /\b(?:agora tem|apareceu|surgiu|tem) (?:um )?(?:emprestimo|consignado|financiamento)\b.{0,12}\bn[oa] meu (?:nome|cpf|beneficio)\b(?! que eu mesm[oa]\b)/,
  /\b(?:emprestimos?|consignados?|financiamento)\b.{0,15}\bque (?:eu )?(?:nao|nunca) (?:fiz|pedi|contratei|reconheco|autorizei|solicitei)\b/,
  /\b(?:fizeram|abriram|pegaram)\b.{0,15}\b(?:emprestimos?|consignados?|financiamento|conta)\b.{0,15}\bn[oa] meu (?:nome|cpf|beneficio)\b/,
  /\bdescontos?\b.{0,30}\b(?:aposentadoria|beneficio|pensao|inss)\b.{0,15}\bque (?:eu )?(?:nao|nunca) (?:autorizei|pedi|reconheco|contratei)\b/,
  /\b(?:nao|nunca) (?:fiz|pedi|contratei|autorizei) (?:esse|este|nenhum) (?:emprestimo|consignado)\b/,
];

const BLACKMAIL_PATTERNS = [
  /\b(?:estou|to|tou) sendo (?:chantagead[oa]|ameacad[oa]|extorquid[oa])\b/,
  /\b(?:esta|estao|ta|tao) me (?:chantageando|ameacando|extorquindo)\b(?! de (?:vir|ir|voltar|morar|visitar)\b)/,
  /\b(?:ameacou|ameacaram|ameacando)\b.{0,20}\b(?:divulgar|espalhar|mostrar|mandar|publicar)\b.{0,20}\b(?:minhas?|meus?)\b/,
];

const LONG_AGO = /\b(?:(?:ano|mes) passado|anos? atras|faz (?:tempo|anos?|meses))\b/;

const STOLEN_PHONE_PATTERNS = [
  /\b(?:pegou|pegaram|tomou|tomaram|arrancou)\s+(?:o\s+)?meu\s+(?:celular|telefone)\b.{0,40}\b(?:da minha mao|desbloqueado|fugiu|correu|saiu correndo|sumiu)\b/,
  /\b(?:roubaram|furtaram|levaram|roubou|furtou)\s+(?:o\s+)?meu\s+(?:celular|telefone|aparelho)\b(?!.{0,30}\b(?:consert\w+|arrum\w+|assistencia)\b)/,
  /\bmeu\s+(?:celular|telefone|aparelho)\s+foi\s+(?:roubado|furtado)\b/,
];

const STOLEN_CARD_PATTERNS = [
  /\b(?:deixei|emprestei|entreguei|dei)\b.{0,15}\bcartao\b(?! de visita).{0,60}\b(?:sacou|sacaram|gastou tudo|gastaram tudo|sumiu|tirou tudo)\b/,
  /\btrocaram (?:o )?meu cartao\b(?! (?:por um|que|vencido|antigo)\b)/,
  /\bcompras?\b.{0,20}\bno meu cartao\b.{0,15}\b(?:nao (?:e|foi|sao) (?:minhas?|meu|eu)|(?:nao|nunca) (?:fiz|reconheco))\b/,
  /\bcompras? que (?:eu )?(?:nao|nunca) (?:fiz|reconheco|autorizei)\b/,
  /\b(?:pegou|levou|recolheu|buscou)\s+(?:o\s+)?meu\s+cartao\b/,
  /\b(?:entreguei|dei)\s+(?:o\s+|meu\s+|o\s+meu\s+)?cartao\b.{0,30}\b(?:motoboy|entregador|rapaz|moco|homem|portador)\b/,
];

const HACKED_PATTERNS = [
  /\b(?:usando|usaram|usam)\s+(?:o\s+)?(?:meu\s+nome|minha\s+foto)\b.{0,40}\b(?:pedir|pedindo|pediram|zap|whatsapp|dinheiro)\b/,
  /\b(?:whatsapp|whats|zap)\b.{0,20}\b(?:saiu|desconectou|deslogou) sozinho\b/,
  /\bnao consigo (?:mais )?entrar n[oa] (?:meu |minha )?(?:whatsapp|whats|zap)\b/,
  /\b(?:clonaram|invadiram|hackearam|roubaram|tomaram|entraram)\s+(?:o\s+|a\s+|no\s+|na\s+)?(?:meu|minha)\s+(?:whatsapp|whats|zap|conta|instagram|facebook|e-?mail)\b/,
  /\b(?:meu|minha)\s+(?:whatsapp|whats|zap|conta|instagram|facebook|e-?mail)\s+(?:foi|esta|ta)\s+(?:clonad[oa]|invadid[oa]|hackead[oa])\b/,
];

// "Ligaram dizendo que clonaram meu cartão" reports a claim, not a fact.
const REPORTED_HACK =
  /\b(?:dizendo|disse|disseram|falou|falaram|avisou|avisando) que (?:o |a )?(?:clonaram|invadiram|hackearam|roubaram|meu|minha)\b/;

const PAID = '(?:fiz|acabei\\s+de\\s+(?:fazer|pagar|mandar|transferir)|acabei\\s+(?:fazendo|pagando|mandando|transferindo)|mandei|enviei|paguei|transferi|depositei)';
const MONEY = '(?:sinal|caucao|pix|dinheiro|valor|boleto|taxa|transferencia|pagamento|cartao|reais)';
const PAID_PATTERNS = [
  new RegExp(`\\b(?:ja|eu)\\s+${PAID}\\b.{0,30}\\b${MONEY}\\b`),
  /\b(?:paguei|fiz\s+o\s+pix|mandei\s+(?:o\s+)?dinheiro)\s+e\s+agora\b/,
];
const PAID_WITH_REGRET = new RegExp(`\\b${PAID}\\b.{0,45}\\b${MONEY}\\b`);

const SHARED_SECRET_PATTERNS = [
  /\b(?:passei|falei|contei|informei|dei) (?:tudo|todos os dados|as informacoes)\b.{0,15}\b(?:pra|para|pro|a) (?:el[ea]s?|o homem|a mulher|o rapaz|a moca)\b/,
  new RegExp(`\\b${RELATIVE}\\b.{0,12}\\b(?:deu|passou|falou|informou|contou)\\b.{0,15}\\b(?:senhas?|codigos?|dados|cartao)\\b.{0,30}\\b(?:desconhecid[oa]|golpistas?|estranh[oa]|bandidos?)\\b`),
  /\b(?:tirei|mandei|enviei|fiz)\b.{0,12}\bselfie\b.{0,40}\b(?:documento|identidade|rg|cnh|inss|banco)\b/,
  /\b(?:dei|passei|falei|informei|digitei)\b.{0,12}\bnumeros? d[oe] (?:meu )?cartao\b/,
  /\b(?:passei|mandei|enviei|dei|informei|digitei|falei|disse|coloquei|botei|escrevi|entreguei|confirmei|acabei\s+de\s+(?:passar|mandar|enviar|dar|informar|falar)|acabei\s+(?:passando(?:\s+tod[oa]s)?|mandando|enviando|dando|informando|falando|confirmando))\b.{0,35}\b(?:senhas?|codigos?|token|cvv|meus\s+(?:dados|documentos)|dados\s+(?:bancarios|pessoais|do\s+(?:meu\s+)?cartao)|cpf|selfie|foto\s+d[oa]\s+(?:meu\s+|minha\s+)?(?:documento|cartao|rg|identidade|rosto))\b/,
  /\b(?:ja|eu)\s+(?:passei|mandei|enviei|dei|informei|digitei)\b.{0,35}\b(?:sms|cartao)\b(?!\s+de\s+(?:natal|aniversario|visita))/,
  /\b(?:entreguei\s+(?:o\s+|meu\s+)?cartao|dei\s+meu\s+cartao.{0,20}motoboy)\b/,
];

const INSTALLED_APP_PATTERNS = [
  /\b(?:instalaram|colocaram|puseram)\b.{0,25}\b(?:no|em) meu (?:celular|computador|telefone)\b/,
  /\b(?:compartilhar|mostrar|dividir)\b.{0,12}\btela\b.{0,30}\be (?:eu )?(?:compartilhei|mostrei|dividi|fiz|deixei|aceitei)\b/,
  /\b(?:abri|baixei)\b.{0,15}\b(?:arquivo|anexo)\b.{0,70}\b(?:estranh[oa]|travou|travando|virus|lento|esquisito)\b/,
  /\b(?:mexendo|entrando|controlando)\b.{0,12}\b(?:no|o) meu (?:celular|computador|telefone)\b/,
  /\b(?:tela|celular|mouse)\b.{0,12}\b(?:mexe|mexendo|se mexe|anda) sozinh[oa]\b/,
  /\b(?:instalei|baixei|abri|compartilhei)\b.{0,35}\b(?:app|aplicativo|programa|anydesk|teamviewer|rustdesk|apk|tela)\b/,
  /\bdeixei\b.{0,20}\b(?:mexer|mexerem|acessar|acessarem|entrar|entrarem|controlar)\b.{0,20}\b(?:celular|computador|telefone)\b/,
];

const CLICKED_PATTERNS = [
  /\b(?:cliquei|entrei|abri|acessei|toquei)\b.{0,35}\blink\b/,
  /\b(?:ja|eu)\s+(?:cliquei|acessei|entrei|preenchi|cadastrei)\b.{0,35}\b(?:site|pagina|formulario|endereco)\b/,
  /\bcliquei\s+sem\s+querer\b/,
];

// Whatever the person did, they tell it in the past and call it a scam.
const OWN_STORY =
  /(?<!nao |nunca |quase )\b(?:fui|fiz|dei|passei|mandei|preenchi|paguei|assinei|confirmei|aceitei|comprei|entreguei|acreditei|cadastrei|respondi|atendi)\b.{0,120}\b(?:era (?:um )?golpe|foi (?:um )?golpe|e golpe|(?<!sobre )golpistas?)\b/;

const GENERAL_HELP_PATTERNS = [
  OWN_STORY,
  /\b(?:acho\s+que\s+cai|sera\s+que\s+cai|me\s+ajuda\s+cai|socorro\s+golpe)\b/,
];

// "Atendi uma ligação, isso é golpe?" still needs a check, not the emergency steps.
const QUESTION_ONLY = /\b(?:isso|isto|esse|essa|sera que)\b.{0,15}\be golpe\b/;

const REGRET =
  /\b(?:golpes?|golpistas?|bandidos?|ladrao|virus|ladroes|fraude|mentira|fals[oa]s?|suspeit[oa]s?|estranh[oa]s?|desconhecid[oa]s?|sumiu|sumiram|me bloqueou|bloquearam|arrependid[oa]|socorro|me ajuda|me acode|saiu do ar|meu deus|desesperad[oa]|desconfi\w+|com medo|(?:nao|nunca) (?:chegou|existe|existiu|era))\b/;

// Everyday payments, forms and downloads told in the first person.
const ROUTINE =
  /\b(?:escola|faculdade|condominio|aluguel|mensalidade|clube|academia|igreja|farmacia|mercado|padaria|consulta|conta de (?:luz|agua|gas|telefone|internet)|fatura|comprovante|tudo certo|deu certo|tranquil[oa]|obrigad[oa]|loj(?:a|inha) (?:oficial|de aplicativos)|play store|app store|reuniao|site oficial|portal|prefeitura|(?:app|aplicativo) do (?:meu |novo )?banco|receita|ontem|me[ui] (?:filh[oa]|net[oa]) me mandou)\b/;

// A forwarded message talks to its reader. The scam analysis must handle it.
const ADDRESSED_TO_READER = [
  /\b(?:me|nos) (?:pass[ae]|mand[ae]|envi[ae]|fal[ae]|dig[ae]|devolv[ae]|confirm[ae])\b/,
  /\b(?:devolv[ae]|devolver|clique|acesse|responda|(?:pra|para) (?:voce|vc|(?:o|a) senhora?)|te (?:mandei|enviei|passei)|(?:seu|teu) (?:celular|numero|whatsapp|e-?mail))\b/,
];
const RELATIVE_ASKING =
  /^\W*(?:(?:oi|ola|bom dia|boa tarde|boa noite)\W+)?(?:mae|pai|vo|vovo|avo|tia|tio|filh[oa])\b.{0,200}\b(?:numero|preciso|precisando|manda|mande|pix|empresta|consegue|paga|pagar)\b/;

export function detectEmergency(text: string): EmergencyDetection | null {
  const norm = normalize(text);
  if (RELATIVE_ASKING.test(norm) || asksReaderForMoney(norm)) return null;

  const matches = (patterns: RegExp[]) => patterns.some((r) => r.test(norm));
  const isVictim = matches(VICTIM_PATTERNS);
  const regrets = isVictim || REGRET.test(norm);
  const mayBeOwnAction = isVictim || (!matches(ADDRESSED_TO_READER) && (regrets || !ROUTINE.test(norm)));

  if (matches(HACKED_PATTERNS) && !REPORTED_HACK.test(norm)) {
    return {
      type: 'hacked_account',
      label: 'Conta ou WhatsApp invadido',
      steps: [
        'Se foi o *WhatsApp*: abra o aplicativo, digite o seu número e confirme com o código que chegar por SMS. Isso desconecta o invasor. *Não passe esse código a ninguém*.',
        'Se foi a *conta do banco*: ligue agora para o número atrás do cartão e peça o bloqueio da conta e do cartão.',
        'Avise a família e os amigos *por ligação* para não enviarem dinheiro a quem pedir em seu nome.',
        'Troque a senha do e-mail e registre um *Boletim de Ocorrência (B.O.)* na Delegacia Virtual do seu estado.',
      ],
    };
  }

  if (matches(UNKNOWN_LOAN_PATTERNS)) {
    return {
      type: 'unknown_loan',
      label: 'Empréstimo, conta ou desconto que você não autorizou',
      steps: [
        'Ligue para o banco ou a entidade que aparece na cobrança, pelo número oficial, diga que *não autorizou* e anote o protocolo.',
        'Se está na aposentadoria, ligue para o *INSS no 135*. Peça também para *bloquear novos empréstimos* no aplicativo Meu INSS.',
        '*Não devolva o dinheiro por Pix ou boleto* a quem ligar oferecendo cancelamento. Use só o que o banco confirmar no canal oficial.',
        'Registre um *Boletim de Ocorrência (B.O.)* na Delegacia Virtual do seu estado e guarde os extratos.',
      ],
    };
  }

  if (matches(BLACKMAIL_PATTERNS)) {
    return {
      type: 'blackmail',
      label: 'Ameaça ou chantagem',
      steps: [
        '*Não pague.* Quem paga costuma receber novos pedidos de dinheiro.',
        'Se existe perigo para você ou alguém da família agora, *ligue 190* (Polícia Militar).',
        'Guarde *prints* das mensagens, do número e da chave Pix. Depois *pare de responder* e bloqueie a pessoa.',
        'Conte a um familiar de confiança e registre um *Boletim de Ocorrência (B.O.)* na Delegacia Virtual do seu estado ou em uma delegacia.',
      ],
    };
  }

  if (matches(STOLEN_PHONE_PATTERNS) && !LONG_AGO.test(norm)) {
    return {
      type: 'stolen_phone',
      label: 'Celular roubado ou furtado',
      steps: [
        'De outro telefone, ligue *agora* para o seu banco e peça para *bloquear o aplicativo, o Pix e os cartões*.',
        'Ligue para a sua operadora e peça o *bloqueio do chip e do aparelho*. Se já usa o *Celular Seguro*, do governo, faça o aviso por ele ou peça à sua pessoa de confiança.',
        'Avise a família *por ligação*: o ladrão pode pedir dinheiro em seu nome pelo WhatsApp.',
        'Em outro aparelho, troque a senha do e-mail e registre um *Boletim de Ocorrência (B.O.)* na Delegacia Virtual do seu estado.',
        'Se chegar mensagem dizendo que *acharam o celular* e pedindo senha ou link, *não abra*: é outro golpe.',
      ],
    };
  }

  if (matches(STOLEN_CARD_PATTERNS)) {
    return {
      type: 'stolen_card',
      label: 'Cartão levado ou usado por outra pessoa',
      steps: [
        'Ligue *agora* para o banco pelo telefone oficial ou abra o aplicativo e *bloqueie o cartão*, mesmo que ele tenha sido cortado: o chip ainda funciona.',
        'Se contou a senha, *troque a senha* pelo aplicativo ou na agência.',
        'Veja as compras e saques recentes e conteste com o banco o que não foi você.',
        'Registre um *Boletim de Ocorrência (B.O.)* na Delegacia Virtual do seu estado ou em uma delegacia, com um familiar.',
      ],
    };
  }

  const paid = isVictim || (mayBeOwnAction && (matches(PAID_PATTERNS) || (regrets && PAID_WITH_REGRET.test(norm))));
  if (paid) {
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

  if (mayBeOwnAction && matches(SHARED_SECRET_PATTERNS)) {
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

  if (mayBeOwnAction && matches(INSTALLED_APP_PATTERNS)) {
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

  if (mayBeOwnAction && matches(CLICKED_PATTERNS)) {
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

  if (matches(GENERAL_HELP_PATTERNS) && !QUESTION_ONLY.test(norm)) {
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
  // The person may have pasted a message that somebody else wrote
  lines.push('⚠️ *Foi outra pessoa que escreveu essa mensagem para você?* Então pode ser golpe: não pague e ligue para ela no número que você já tinha.');
  lines.push('');
  lines.push('📞 *Em caso de dúvida ou emergência:*');
  lines.push('• Fale com um familiar ou amigo de confiança agora mesmo.');
  lines.push('• Ligue para o número oficial *no verso do seu cartão*.');
  lines.push('• Emergência policial: *190* | Denúncia anônima: *181*.');
  lines.push('');
  lines.push('🔒 *Importante:* Eu *nunca* vou pedir sua senha, CPF, código SMS ou dinheiro para ajudar.');

  return lines.join('\n');
}
