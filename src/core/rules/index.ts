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
import { clickLinkCallToAction } from './clickLinkCallToAction.js';
import { secrecyIsolation } from './secrecyIsolation.js';
import { accountConfirmationLink } from './accountConfirmationLink.js';
import { socialPageLockout } from './socialPageLockout.js';
import { cryptoPaymentRequest } from './cryptoPaymentRequest.js';
import { videoBlackmail } from './videoBlackmail.js';
import { personalMoneyRequest } from './personalMoneyRequest.js';
import { familyEmergencyMoney } from './familyEmergencyMoney.js';
import { kidnapThreat } from './kidnapThreat.js';
import { romanceMoney } from './romanceMoney.js';
import { identityPhotoRequest } from './identityPhotoRequest.js';
import { loanReturn } from './loanReturn.js';
import { guaranteedProfit } from './guaranteedProfit.js';
import { fakeTechSupport } from './fakeTechSupport.js';
import { utilityCutoff } from './utilityCutoff.js';
import { advanceDeposit } from './advanceDeposit.js';
import { giftCardRequest } from './giftCardRequest.js';
import { cashMachineGuidance } from './cashMachineGuidance.js';
import { accountAccessThreat } from './accountAccessThreat.js';
import { legalAttachment } from './legalAttachment.js';
import { riskyRequest } from './riskyRequest.js';
import { wrongNumberFriend } from './wrongNumberFriend.js';
import { loanUpfrontFee } from './loanUpfrontFee.js';
import { sellerRelease } from './sellerRelease.js';
import { healthCharge } from './healthCharge.js';
import { rewardReturnFee } from './rewardReturnFee.js';
import { debtIntimidation } from './debtIntimidation.js';
import { troubleMoneyRequest } from './troubleMoneyRequest.js';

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
  clickLinkCallToAction,
  secrecyIsolation,
  accountConfirmationLink,
  socialPageLockout,
  cryptoPaymentRequest,
  videoBlackmail,
  personalMoneyRequest,
  familyEmergencyMoney,
  kidnapThreat,
  romanceMoney,
  identityPhotoRequest,
  loanReturn,
  guaranteedProfit,
  fakeTechSupport,
  utilityCutoff,
  advanceDeposit,
  giftCardRequest,
  cashMachineGuidance,
  accountAccessThreat,
  legalAttachment,
  riskyRequest,
  wrongNumberFriend,
  loanUpfrontFee,
  sellerRelease,
  healthCharge,
  rewardReturnFee,
  debtIntimidation,
  troubleMoneyRequest,
];
