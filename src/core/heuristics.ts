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
    .normalize('NFKC')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\p{Cf}]/gu, '')
    .replace(/\s+/g, ' ');
}

const HEURISTIC_RULES: HeuristicRule[] = [
  {
    code: 'advance_fee_release',
    category: 'payment',
    severity: 'high',
    weight: 46,
    title: 'Cobrança para liberar dinheiro ou concluir uma venda',
    explanation: 'Abra a plataforma por conta própria e confira o saldo. Não envie dinheiro para receber uma venda ou desbloquear um saque.',
    patterns: [
      /\b(taxa|tarifa)\b.{0,45}\b(liberar|liberacao|creditar)\b.{0,26}\b(valores|saldo|saque|dinheiro|venda|pagamento)\b/,
      /\bprimeira venda\b.{0,85}\b(reembolsad[ao]|pago|paga|pagar|ressarci[rd]\w*)\b.{0,18}\btaxa\b/,
      /\b(pague|pagamento|pagar)\b.{0,18}\btaxa de (ativacao|venda)\b.{0,60}\b(venda|creditar|saldo)\b/,
      /\b(cancelara|cancelaremos|cancelar)\b.{0,26}\bvenda\b.{0,48}\b(pagar|cobrada|cobrar)\b.{0,15}\bmulta\b/,
      /\b(emprestimo|credito)\b.{0,65}\b(pagar|depositar|adiantar)\b.{0,15}\bseguro prestamista\b/,
      /\b(pix|pague|deposito|transferencia)\b.{0,25}\bseguro prestamista\b.{0,95}\b(liberacao|liberar)\b.{0,20}\b(credito|emprestimo)\b/,
    ],
  },
  {
    code: 'unverified_release_link',
    category: 'social_engineering',
    severity: 'medium',
    weight: 24,
    title: 'Pedido para salvar contato e acessar link de liberação',
    explanation: 'Salvar um número não comprova quem enviou a mensagem. Confira o pedido no aplicativo da loja.',
    patterns: [
      /\b(salve|adicione|cadastre)\b.{0,25}\b(contato|numero)\b.{0,55}\blink\b.{0,55}\b(liberacao|pagamento|saque)\b/,
    ],
  },
  {
    code: 'hiring_conditions',
    category: 'social_engineering',
    severity: 'medium',
    weight: 27,
    title: 'Condições suspeitas para conseguir uma vaga',
    explanation: 'Confirme a vaga com a empresa por um canal que você encontrou por conta própria antes de pagar por cursos, exames ou enviar documentos.',
    patterns: [
      /\b(contratacao|admissao|registro em carteira|processo seletivo)\b.{0,95}(?<!nao |nao e |nao sera )\b(necessario|obrigatorio|urgente|exigimos|solicitamos)\b.{0,60}\bcurso\b/,
      /\b(pagamento|pague|pix|deposito|taxa)\b.{0,38}\bexame admissional\b.{0,65}\b(reembols\w+|primeiro salario|devolv\w+)\b/,
      /\b(processo admissional|contratacao)\b.{0,50}\b(acesse|clique)\b.{0,30}\blink (abaixo|a seguir)\b/,
    ],
  },
  {
    code: 'debt_collection_pressure',
    category: 'urgency',
    severity: 'medium',
    weight: 25,
    title: 'Pressão para fechar acordo sob ameaça de restrição',
    explanation: 'Verifique a origem da dívida com o credor por um canal conhecido. A ameaça de protesto não comprova que a cobrança é verdadeira.',
    patterns: [
      /\bagendad[oa]\b.{0,70}\bprotesto\b.{0,55}\b(restricao|penhora|bloqueio)\b/,
      /\b(formalize|faca|feche)\b.{0,18}\bacordo\b.{0,38}\bhoje\b.{0,50}\b(bloqueio|medidas judiciais|penhora|protesto)\b/,
      /\b(acao|cobranca|processo) extrajudicial\b.{0,80}\b(paralise|evite|suspenda)\b.{0,45}\b(negativacao|ajuizamento|bloqueio)\b/,
    ],
  },
  {
    code: 'daily_income_pitch',
    category: 'prize',
    severity: 'medium',
    weight: 27,
    title: 'Promessa de dinheiro por dia com pouco trabalho',
    explanation: 'Confira a vaga no site da empresa. Não deposite dinheiro para começar a trabalhar ou receber comissões.',
    patterns: [
      /\b(tarefas?|meio periodo|horas vagas|poucos minutos|renda extra|curtir videos|avaliar produtos)\b.{0,95}\b(ganhar|ganhe|receber|lucrar|renda extra)\b.{0,55}(?:r\$|reais\b).{0,35}\b(por dia|diari[oa]s?|diariamente)\b/,
      /\b(ganhe|lucre|voce pode ganhar)\b (?:pelo menos |mais de |ate )?(?:r\$ *)?[\d.*]+(?:,\d\d)? reais (?:por dia|diarios)\b/,
    ],
  },
  {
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
  },
  {
    code: 'rewards_redemption_deadline',
    category: 'prize',
    severity: 'medium',
    weight: 25,
    title: 'Oferta de resgate perto do vencimento',
    explanation: 'Confira se os pontos existem e quando vencem no aplicativo que você já usa para consultar seu saldo.',
    patterns: [
      /\b(pontos|milhas|pontuacao)\b.{0,60}\b(disponive(?:l|is) para resgate|resgate disponivel)\b.{0,35}\b(proxim[oa]s? de (expirar|vencer)|prestes a (expirar|vencer))\b/,
    ],
  },
  {
    code: 'expiring_rewards',
    category: 'prize',
    severity: 'high',
    weight: 48,
    title: 'Resgate de pontos com prazo e pedido de ação',
    explanation: 'Confira a validade dos pontos diretamente no aplicativo do programa, sem usar o endereço recebido.',
    patterns: [
      /\b(pontos|milhas|pontuacao|pts)\b.{0,55}\b(expiram?|expirando|vencem?|vencendo|a expirar)\b.{0,85}\b(acesse|resgate|troque|clique|acesse:|https?)\b/,
      /\b(resgate|troque)\b.{0,40}\b(pontos|milhas|pts)\b.{0,35}\b(expiram?|vencem?)\b.{0,70}(?:https?:|www\.|\.(?:com|xyz|top|vip|br)\b)/,
    ],
  },
  {
    code: 'parcel_authorization',
    category: 'delivery',
    severity: 'high',
    weight: 46,
    title: 'Pedido de autorização para liberar encomenda',
    explanation: 'Confira o rastreio no aplicativo da transportadora. Evite confirmar a entrega por um link enviado por mensagem.',
    patterns: [
      /\b(sedex|correios|encomenda|pacote|pedido)\b.{0,95}\b(autorize aqui|confirme (a |sua )?liberacao|liberacao alfandegaria|foi taxad[oa]|foi tributad[oa])\b.{0,60}\b(acesse|clique|https?|aguardando confirmacao)\b/,
    ],
  },
  {
    code: 'bank_callback_sms',
    category: 'impersonation',
    severity: 'high',
    weight: 50,
    title: 'Aviso de compra ou acesso com pedido para ligar',
    explanation: 'O telefone indicado na mensagem pode ser de uma falsa central. Confira pelo aplicativo do banco ou pelo número impresso no cartão.',
    patterns: [
      /\b(comp ?ra|transacao|pix|pagamento|acesso|transferencia|t[o0]ken|dispositivo|conta (foi )?acessada)\b.{0,140}\b(nao (reconhec[ae]|foi voce|autorizou)|desconhec[ae]|para (cancelar|contestar))\b(?: (?:ess[ae]|est[ae]|[oa]) (?:operacao|compra|movimentacao|transacao|pagamento|acesso|pix))?[?!.,:;\s-]{0,12}(ligue|telefone|contate|entre em contato)\b.{0,55}(?:\b0800|(?:\d[\s().-]{0,3}){7}\d|\*{4,})/,
      /\b(compra|transacao|pix|pagamento|acesso|transferencia) (aprovad[oa]|autorizad[oa]|em analise|em processamento)\b.{0,100}\b(ligue|conteste|cancele|contate|central)\b.{0,25}\b0800[ .-]?\d/,
    ],
  },
  {
    code: 'verification_code_request',
    category: 'credentials',
    severity: 'high',
    weight: 48,
    title: 'Pedido para repassar código de verificação',
    explanation: 'Quem pede esse código pode tentar entrar na sua conta. Não repasse o código recebido no celular.',
    patterns: [
      /(?<!nao |nunca )\b(manda|mande|envia|envie|informe|passa|passe|encaminhe|repasse|diga)\b.{0,32}\b(codigo|pin)\b.{0,25}\b(sms|whatsapp|verificacao|confirmacao|seis digitos|6 digitos|que (acabou de chegar|chegou))\b/,
    ],
  },
  {
    code: 'pix_wrong_recipient',
    category: 'payment',
    severity: 'high',
    weight: 50,
    title: 'Pedido para devolver Pix em outra chave',
    explanation: 'Confira o extrato no aplicativo do banco. Não faça um novo Pix para a chave indicada na mensagem.',
    patterns: [
      /\bpix\b.{0,85}(?<!nao |nunca )\b(devolv[ae]|devolver|devolucao|reembolse|manda de volta)\b.{0,55}\b(outra (chave|conta)|chave diferente|conta diferente|chave da minha|chave do meu)\b/,
      /\bpix\b.{0,30}\b(errad[oa]|por engano)\b.{0,65}(?<!nao |nunca )\b(devolv[ae]|devolver|manda de volta)\b.{0,45}\b(nessa|nesta|essa|esta|seguinte) chave\b/,
    ],
  },
  {
    code: 'safe_account_transfer',
    category: 'impersonation',
    severity: 'high',
    weight: 52,
    title: 'Transferência para uma suposta conta segura',
    explanation: 'Desconfie de quem pede para mover seu dinheiro para protegê-lo. Encerre o contato e procure o banco pelo aplicativo oficial.',
    patterns: [
      /(?<!nao |nunca )\b(transfira|transferir|mande|envie|faca (um )?pix|movimente)\b.{0,70}\b(conta (segura|protegida|de seguranca|de protecao)|chave de seguranca do banco)\b/,
      /\b(pix|transferencia)\b.{0,25}\b(de teste|de seguranca|de validacao)\b.{0,60}\b(cancelar|estornar|bloquear|fraude|invasao)\b/,
    ],
  },
  {
    code: 'legal_advance_fee',
    category: 'impersonation',
    severity: 'high',
    weight: 48,
    title: 'Cobrança antecipada para receber dinheiro da Justiça',
    explanation: 'Confirme a cobrança com seu advogado pelo telefone que você já conhecia antes desta mensagem.',
    patterns: [
      /\b(ganhamos (a causa|o processo|a acao)|processo (foi )?ganho|precatorio|alvara judicial|indenizacao liberada)\b.{0,115}\b(pague|pagar|depositar|deposite|envie|faca)\b.{0,40}\b(pix|taxa|custas|imposto)\b/,
      /\b(pague|pagar|deposite|depositar)\b.{0,35}\b(taxa|custas|imposto)\b.{0,45}\b(liberar|receber|sacar)\b.{0,35}\b(precatorio|indenizacao|alvara|valor do processo)\b/,
    ],
  },
  {
    code: 'paid_task_deposit',
    category: 'prize',
    severity: 'high',
    weight: 48,
    title: 'Pedido de depósito para ganhar com tarefas',
    explanation: 'Desconfie de trabalhos que exigem dinheiro para liberar tarefas, comissões ou saques.',
    patterns: [
      /\b(curtir videos|curtir fotos|avaliar produtos|avaliar hoteis|tarefas remuneradas|tarefas pagas|missoes pagas)\b.{0,120}\b(deposite|faca (um )?(deposito|pix)|pague (uma |a )?taxa|recarregue (a |sua )?conta)\b/,
      /\b(deposite|faca (um )?deposito|recarregue (a |sua )?conta)\b.{0,50}\b(liberar|desbloquear)\b.{0,30}\b(tarefas?|missoes|comissao|comissoes|saque)\b/,
    ],
  },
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
      /(?<!nao |nunca |jamais |evite )\b(responda|responder|retorne)\b.{0,30}\b(e-mail|email|mensagem|whatsapp)\b.{0,20}\b(dados bancarios|senha|token|cvv)\b/,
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
      /\b(mae|pai|vo|vovo|tia|tio)\b.{0,60}\b(meu novo numero|meu numero novo|mudei de numero|perdi (o |meu )?celular|troquei de chip)\b/,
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
      /\b(compra\s+(suspeita|nao\s+reconhecida)|transacao\s+suspeita|clonad[oa]|invasao\s+na\s+conta|tentativa\s+de\s+golpe\s+na\s+sua\s+conta)\b/,
      /\b(motoboy|portador|mensageiro)\b.{0,40}\b(buscar|recolher|retirar|pegar|coletar)\b.{0,25}\b(cartao|chip|senha)\b/,
      /\b(cartao|chip)\b.{0,45}\b(motoboy|portador|mensageiro)\b/,
      /\b(retirar o cartao|recolher o cartao|corte o cartao|nao corte o chip)\b/,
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
      /\b(encomenda|pacote|objeto|entrega|pedido)\b.{0,35}\b(retid[oa]|taxa|taxad[oa]|tributad[oa]|alfandega|despacho|liberacao|pendente|erro\s+no\s+endereco|atualizar\s+endereco)\b/,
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
      /\b(prova de vida|malha fina|restituicao|cnh suspensa|divida ativa|cpf (pendente|irregular|suspenso|bloqueado|cancelado))\b/,
      /\b(receita federal|gov\.?br|inss|detran)\b.{0,100}\b(bloque\w+|suspens\w+|irregular|pendencia|regularize|pague|pix|clique|https?|urgente|recadastre|atualize|resgate|liberad[oa])\b/,
      /\b(regularize|pague|urgente|recadastre|bloquead[oa]|suspens[oa]|beneficio liberado)\b.{0,80}\b(receita federal|gov\.?br|inss|detran)\b/,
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

// Remove only the specific advice, preserving any subsequent request in the same message.
function withoutSafetyAdvice(text: string): string {
  return text
    .replace(/\b(nao|nunca|jamais) (informe|envie|forneca|compartilhe|passe) (?:(?:seus?|suas?) )?(cpf|senhas|codigos|documentos|dados bancarios|dados pessoais)\b/g, ' ')
    .replace(/\b(?:nao|nunca|jamais) (?:forneca|envie|divulgue)(?: ou compartilhe)? (?:sua )?senha de acesso\b/g, ' ')
    .replace(/\b(?:nunca|nao|jamais) (?:envie|mande|informe|passe|repasse|compartilhe|forneca|digite|confirme|encaminhe) (?:(?:o|a|seu|sua|o seu|a sua) )?(?:senha(?: do cartao| de acesso| eletronica)?|codigo(?: de verificacao| do whatsapp| sms| de 6 digitos| que chegou)?|token|cvv|pin|tela)\b/g, ' ')
    .replace(/\b(?:nunca|nao|jamais) (?:instale|baixe|abra) (?:(?:o|um) )?(?:anydesk|teamviewer|rustdesk|app|aplicativo|apk)\b/g, ' ')
    .replace(/\babra (?:o |seu )?(?:app|aplicativo) oficial\b/g, ' ');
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
