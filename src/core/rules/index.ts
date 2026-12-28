import type { SignalCategory, SignalSeverity } from '../types.js';
import { advanceFeeRelease } from './advanceFeeRelease.js';
import { unverifiedReleaseLink } from './unverifiedReleaseLink.js';
import { hiringConditions } from './hiringConditions.js';
import { debtCollectionPressure } from './debtCollectionPressure.js';
import { dailyIncomePitch } from './dailyIncomePitch.js';
import { parcelTaxHold } from './parcelTaxHold.js';
import { rewardsRedemptionDeadline } from './rewardsRedemptionDeadline.js';
import { expiringRewards } from './expiringRewards.js';
import { parcelAuthorization } from './parcelAuthorization.js';
import { bankCallbackSms } from './bankCallbackSms.js';
import { verificationCodeRequest } from './verificationCodeRequest.js';
import { pixWrongRecipient } from './pixWrongRecipient.js';
import { safeAccountTransfer } from './safeAccountTransfer.js';
import { legalAdvanceFee } from './legalAdvanceFee.js';
import { paidTaskDeposit } from './paidTaskDeposit.js';
import { urgencyThreat } from './urgencyThreat.js';
import { urgencyTime } from './urgencyTime.js';
import { paymentPixPressure } from './paymentPixPressure.js';
import { askCredentialsOrCode } from './askCredentialsOrCode.js';
import { remoteAccessApp } from './remoteAccessApp.js';
import { fakeRelativeNewNumber } from './fakeRelativeNewNumber.js';
import { fakeBankCentral } from './fakeBankCentral.js';
import { fakePrizeMoney } from './fakePrizeMoney.js';
import { fakeDelivery } from './fakeDelivery.js';
import { govCpfInssLure } from './govCpfInssLure.js';

export interface HeuristicRule {
  code: string;
  category: SignalCategory;
  severity: SignalSeverity;
  weight: number;
  title: string;
  explanation: string;
  patterns: RegExp[];
}

export const HEURISTIC_RULES: HeuristicRule[] = [
  advanceFeeRelease,
  unverifiedReleaseLink,
  hiringConditions,
  debtCollectionPressure,
  dailyIncomePitch,
  parcelTaxHold,
  rewardsRedemptionDeadline,
  expiringRewards,
  parcelAuthorization,
  bankCallbackSms,
  verificationCodeRequest,
  pixWrongRecipient,
  safeAccountTransfer,
  legalAdvanceFee,
  paidTaskDeposit,
  urgencyThreat,
  urgencyTime,
  paymentPixPressure,
  askCredentialsOrCode,
  remoteAccessApp,
  fakeRelativeNewNumber,
  fakeBankCentral,
  fakePrizeMoney,
  fakeDelivery,
  govCpfInssLure,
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
