import type { HeuristicRule } from './index.js';

export const remoteAccessApp: HeuristicRule = {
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
};
