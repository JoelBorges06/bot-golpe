import type { HeuristicRule } from './index.js';

/** Safety net for new campaigns: flags the risky action itself, whatever the story. */
export const riskyRequest: HeuristicRule = {
  code: 'risky_request',
  category: 'social_engineering',
  severity: 'medium',
  weight: 22,
  title: 'Pedido que precisa de confirmação',
  explanation: 'A mensagem pede dinheiro, dados ou uma ação por link ou telefone. Confirme por um contato que você já conhecia antes de fazer.',
  patterns: [
    /(?<!nao |nunca |jamais )\batualize (?:os |seus )?dados d[oe] (?:seu )?cartao\b/,
    /\b(?:paga|pague|pagar) (?:so|apenas|somente) o (?:frete|envio)\b/,
    /(?<!nao |nunca |jamais )\bconfirme seus dados\b/,
    /(?<!nao |nunca |jamais )\bregularize pelo link\b/,
    /(?<!nao |nunca |jamais )\bresponda\b.{0,15}\bcom seus dados\b/,
    /\b(?:me )?(?:manda|mande|envia|envie) (?:o |um |esse )?dinheiro\b/,
    /\bresgate (?:agora|hoje|ja)\b/,
    /\bpara (?:sacar|receber|liberar)\b.{0,40}\b(?:transferir|transfira|depositar|deposite|pagar|pague)\b/,
    /\b(?:recarregue|deposite|compre)\b.{0,25}\be ganhe\b/,
    /\b(?:validacao|atualizacao|recadastramento) cadastral\b.{0,40}\b(?:urgente|imediat\w+|hoje|link)\b/,
    /(?<!nao |nunca |jamais |links? ["“])\b(?:clique|clicando|toque|troque|resgate|atualize|confirme|pague|cadastre-se|ative|garanta)\b.{0,45}\b(?:aqui|(?:no|neste|nesse|pelo|o) link)\b/,
    /(?<!nao |nunca |jamais )(?<!nao me |nunca me )\b(?:passe|passa|mande|manda|envie|envia)\b.{0,20}\b(?:seus? (?:documentos?|dados)|foto segurando)\b/,
    /\b(?:pode|poderia|consegue|tem como|da pra|da para) (?:me )?(?:fazer|faz|mandar) (?:um |o )?pix\b/,
    /(?<!nao )\bpague (?:apenas|so|somente)\b/,
    /(?<!nao |nunca )\b(?:ligue|telefone)\b.{0,25}\b(?:para|pra) (?:este|esse|o) numero\b(?! (?:que esta )?(?:do|no|atras|impresso|oficial))/,
    /\b(?:deixe|deixa|permita|preciso)\b.{0,15}\bacess(?:ar|o)\b.{0,15}\b(?:tela|computador|celular)\b/,
    /(?:\bse (?:voce )?nao |(?<!nao ))\bconfirmar o codigo\b/,
    /\bprecis(?:o|ando) de ajuda (?:com|para pagar)\b.{0,15}\b(?:aluguel|contas?|boleto|remedio|dinheiro|divida)\b/,
    /\b(?:ganhe|ganhou|gratis)\b.{0,40}\b(?:respondendo|pesquisa|frete|cadastr\w+)\b/,
  ],
};
