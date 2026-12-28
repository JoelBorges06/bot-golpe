// Public reports, preserving the redactions. These are not private customer records.
export const reportedSms = [
  // https://www.reclameaqui.com.br/banco-do-brasil/mensagem-recebida-do-numero-em-nome-do-bb_pAVeOsFig4X1yfF5/
  'BB Informa: Compra aprovada no valor de 5.******* reais na loja CASAS BAHIA. Caso nao reconheca LIGUE: ******* ******* *******',
  // https://www.reclameaqui.com.br/banco-do-brasil/recebi-o-mesmo-sms-de-compra-desconhecida-em-dois-numeros-de-celular_TPasdtyPWrKn03K1/
  'Compra em análise no valor de R$2.*******,00 via app CASAS BAHIA, caso não reconheça ligue para área de segurança **************.',
  // https://www.reclameaqui.com.br/banco-bradesco-cartoes-american-express-visa-mastercard-e-elo/mensagem-no-sms-sobre-cobranca_iabAznWYvwFEn_6j/
  'Compra aprovada no valor de 4.*******,00 em PONTO FRIO atraves do app Bradesco. Caso nao reconheca ligue para ******* ******* *******',
  // https://www.reclameaqui.com.br/bradescard/sms-suspeito-de-compra-nao-reconhecida-nas-casas-bahia-possivel-tentativa-de_K878MDzSJxSTdhkd/
  'Compra em análise no valor de R$ 3.750,00 via app.Casas Bahia Caso não reconheça, ligue para a área de segurança: *****',
];

// Synthetic controls paired with the risky instructions.
export const benignControls = [
  'Compra aprovada no supermercado por R$ 32,90.',
  'Compra aprovada. Se não reconhece, abra o app oficial do banco.',
  'Compra aprovada. Caso não reconheça, ligue para o número no verso do cartão.',
  'Nunca informe sua senha.',
  'Não envie o código de verificação para ninguém.',
  'Nunca passe a senha do cartão.',
  'Abra o aplicativo oficial do banco e consulte o extrato.',
  'Não compartilhe a tela.',
  'Não instale o AnyDesk.',
  'A compra está em análise. Aguarde a confirmação.',
];
