import type { HeuristicRule } from './index.js';

export const videoBlackmail: HeuristicRule = {
  code: 'video_blackmail',
  category: 'social_engineering',
  severity: 'high',
  weight: 52,
  title: 'Ameaça de divulgar vídeo ou apagar gravação após pagamento',
  explanation: 'Não pague nem responda à ameaça. Guarde a mensagem e procure alguém de confiança.',
  patterns: [
    /\b(?:fotos?|videos?|conversas|nudes|imagens)\b.{0,30}\b(?:mand[ae]|pag(?:ue|a)|transfira|deposit[ae]|quero)\b.{0,30}\b(?:ou|senao|se nao)\b.{0,12}\b(?:envio|mando|mostro|posto|publico|divulgo|espalho|vou (?:enviar|mandar|mostrar|postar|divulgar|espalhar))\b/,
    /\b(?:invadi|hackeei|tenho acesso (?:a|ao)|controlo)\b.{0,20}\b(?:sua camera|seu (?:celular|computador|aparelho))\b.{0,160}\b(?:gravei|gravacao|contatos|bitcoin|pague|mande)\b/,
    /\b(?:pagamento|receber o dinheiro|voce pagar)\b.{0,42}\b(?:apagar|apago|apagarei|remover|removerei|deletar|deletarei|excluir|excluirei)\b.{0,20}\b(?:video|gravacao|fotos?|imagens)\b/,
    /\b(?:posso enviar|vou enviar|enviarei|vou divulgar|divulgarei|vou compartilhar)\b.{0,22}\b(?:video|fotos?|imagens|gravacao)\b.{0,70}\b(?:seus contatos|seus e-mails|contatos (?:em|nas) redes sociais)\b/,
    /\b(?:video|gravacao|foto)\b.{0,25}\b(?:pode ser|sera) (?:enviad[oa]|divulgad[oa])\b.{0,50}\b(?:suas redes sociais|seus contatos)\b/,
  ],
};
