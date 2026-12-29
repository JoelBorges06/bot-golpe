import type { OfficialChannel } from './types.js';

export const OFFICIAL_CHANNELS: OfficialChannel[] = [
  {
    id: 'receita-federal',
    name: 'Receita Federal (CPF / Imposto de Renda)',
    keywords: ['receita federal', 'cpf', 'imposto de renda', 'malha fina', 'restituição', 'restituicao', 'irpf', 'gov.br'],
    officialDomains: ['gov.br', 'receita.fazenda.gov.br', 'servicos.receita.fazenda.gov.br', 'cav.receita.fazenda.gov.br'],
    guidance: 'Consulte seu CPF apenas pelo site ou aplicativo oficial do Gov.br ou da Receita Federal (endereços sempre terminam em .gov.br).',
    channelUrl: 'https://www.gov.br/receitafederal',
  },
  {
    id: 'inss',
    name: 'INSS (Aposentadoria / Benefícios / Prova de Vida)',
    keywords: ['inss', 'aposentadoria', 'aposentado', 'benefício', 'beneficio', 'prova de vida', 'consignado', 'meu inss', 'pensão', 'pensao'],
    officialDomains: ['gov.br', 'meu.inss.gov.br'],
    guidance: 'Use somente o aplicativo "Meu INSS" ou o site meu.inss.gov.br. O INSS não pede senha nem pagamento por WhatsApp.',
    channelUrl: 'https://meu.inss.gov.br',
    phone: '135',
  },
  {
    id: 'caixa',
    name: 'Caixa Econômica Federal',
    keywords: ['caixa economica', 'caixa federal', 'banco caixa', 'app da caixa', 'aplicativo da caixa', 'conta da caixa', 'agencia da caixa', 'cartao da caixa', 'caixa informa', 'fgts', 'bolsa família', 'bolsa familia', 'auxílio', 'auxilio', 'caixa tem'],
    officialDomains: ['caixa.gov.br', 'gov.br'],
    guidance: 'Confira sempre pelo aplicativo oficial da Caixa ou Caixa Tem, ou procure uma agência.',
    channelUrl: 'https://www.caixa.gov.br',
    phone: '4004-0104 (capitais) ou 0800-104-0104',
  },
  {
    id: 'banco-do-brasil',
    name: 'Banco do Brasil',
    keywords: ['banco do brasil', 'bb', 'ourocard'],
    officialDomains: ['bb.com.br'],
    guidance: 'Abra o aplicativo oficial do Banco do Brasil (não clique no link da mensagem) ou ligue para o número atrás do seu cartão.',
    channelUrl: 'https://www.bb.com.br',
    phone: '4004-0001 (capitais) ou 0800-729-0001',
  },
  {
    id: 'itau',
    name: 'Itaú',
    keywords: ['itau', 'itaú', 'personnalite', 'personnalité'],
    officialDomains: ['itau.com.br', 'itaucard.com.br'],
    guidance: 'Verifique pelo aplicativo oficial do Itaú ou ligue para o telefone que está atrás do seu cartão.',
    channelUrl: 'https://www.itau.com.br',
    phone: '4004-4828 (capitais) ou 0800-970-4828',
  },
  {
    id: 'bradesco',
    name: 'Bradesco',
    keywords: ['bradesco'],
    officialDomains: ['bradesco.com.br', 'banco.bradesco'],
    guidance: 'Confira pelo aplicativo oficial do Bradesco ou ligue para o telefone impresso no verso do seu cartão.',
    channelUrl: 'https://banco.bradesco',
    phone: '4002-0022 (capitais) ou 0800-570-0022',
  },
  {
    id: 'santander',
    name: 'Santander',
    keywords: ['santander'],
    officialDomains: ['santander.com.br'],
    guidance: 'Confirme pelo aplicativo oficial do Santander ou ligue para o número no verso do cartão.',
    channelUrl: 'https://www.santander.com.br',
    phone: '4004-3535 (capitais) ou 0800-702-3535',
  },
  {
    id: 'nubank',
    name: 'Nubank',
    keywords: ['nubank', 'roxinho'],
    officialDomains: ['nubank.com.br', 'nu.com'],
    guidance: 'Fale apenas pelo chat dentro do aplicativo oficial do Nubank. Desconfie de ligações pedindo transferência ou instalação de apps.',
    channelUrl: 'https://nubank.com.br',
    phone: '0800-591-2117',
  },
  {
    id: 'correios',
    name: 'Correios',
    keywords: ['correios', 'encomenda', 'pacote', 'objeto retido', 'alfândega', 'alfandega', 'taxa de despacho', 'rastreamento'],
    officialDomains: ['correios.com.br'],
    guidance: 'Consulte o código de rastreamento somente no site ou aplicativo oficial dos Correios (correios.com.br).',
    channelUrl: 'https://www.correios.com.br',
    phone: '3003-0100 (capitais) ou 0800-725-7282',
  },
  {
    id: 'banco-central',
    name: 'Banco Central (Valores a Receber / Pix)',
    keywords: ['banco central', 'valores a receber', 'dinheiro esquecido', 'svr', 'bacen'],
    officialDomains: ['bcb.gov.br', 'valoresareceber.bcb.gov.br'],
    guidance: 'A consulta de Valores a Receber é gratuita e feita apenas em valoresareceber.bcb.gov.br. O Banco Central nunca pede Pix ou dados por WhatsApp.',
    channelUrl: 'https://valoresareceber.bcb.gov.br',
  },
  {
    id: 'serasa',
    name: 'Serasa / Negativação',
    keywords: ['serasa', 'spc', 'nome sujo', 'negativado'],
    officialDomains: ['serasa.com.br', 'serasalimpa.com.br'],
    guidance: 'Consulte a situação do seu nome somente no aplicativo oficial da Serasa ou no site serasa.com.br.',
    channelUrl: 'https://www.serasa.com.br',
  },
  {
    id: 'detran',
    name: 'Detran / CNH / Multas',
    keywords: ['detran', 'cnh', 'carteira de motorista', 'multa de trânsito', 'multa de transito', 'ipva'],
    officialDomains: ['gov.br', 'detran.sp.gov.br', 'detran.rj.gov.br', 'detran.mg.gov.br'],
    guidance: 'Consulte CNH e multas apenas no aplicativo "Carteira Digital de Trânsito" ou no site oficial do Detran do seu estado (sempre .gov.br).',
    channelUrl: 'https://www.gov.br/transportes',
  },
];

export const DEFAULT_VERIFICATION_CHANNEL: OfficialChannel = {
  id: 'geral',
  name: 'Canal Oficial da Instituição',
  keywords: [],
  officialDomains: [],
  guidance: 'Procure o site ou aplicativo oficial por conta própria, ou ligue para o número que está atrás do seu cartão. Nunca use os links ou telefones enviados na mensagem suspeita.',
  channelUrl: 'https://www.gov.br',
};

export function matchOfficialChannels(
  text: string,
  extraNames: string[] = []
): OfficialChannel[] {
  // Whole words only: "continua" is not Nubank and "railway" is not Santander
  const plain = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const haystack = ` ${plain(`${text} ${extraNames.join(' ')}`).replace(/[^a-z0-9.]+|\.(?![a-z0-9])/g, ' ')} `;
  const matched: OfficialChannel[] = [];

  for (const channel of OFFICIAL_CHANNELS) {
    const isHit = channel.keywords.some((kw) => [` ${plain(kw)} `, ` ${plain(kw)}s `].some((word) => haystack.includes(word)));
    if (isHit) {
      matched.push(channel);
    }
  }

  return matched.slice(0, 2);
}

export function findOfficialDomainOwner(hostname: string): OfficialChannel | undefined {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  for (const channel of OFFICIAL_CHANNELS) {
    for (const domain of channel.officialDomains) {
      if (host === domain || host.endsWith(`.${domain}`)) {
        return channel;
      }
    }
  }
  return undefined;
}
