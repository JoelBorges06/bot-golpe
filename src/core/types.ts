export type RiskLevel = 'high' | 'medium' | 'low' | 'unknown';

export type SignalCategory =
  | 'urgency'
  | 'payment'
  | 'credentials'
  | 'link'
  | 'impersonation'
  | 'prize'
  | 'social_engineering'
  | 'delivery'
  | 'government'
  | 'privacy'
  | 'ai_finding';

export type SignalSeverity = 'high' | 'medium' | 'low';

export interface RiskSignal {
  code: string;
  category: SignalCategory;
  severity: SignalSeverity;
  weight: number;
  title: string;
  explanation: string;
  source: 'local' | 'url' | 'ai';
}

export interface UrlFinding {
  raw: string;
  normalized: string;
  hostname: string;
  isOfficial: boolean;
  officialInstitution?: string;
  isShortener: boolean;
  isIpAddress: boolean;
  isHttpOnly: boolean;
  isPunycode: boolean;
  suspiciousTld?: string;
  impersonatedBrand?: string;
  suspiciousSubdomainTrick: boolean;
  riskPoints: number;
  reasons: string[];
}

export interface OfficialChannel {
  id: string;
  name: string;
  keywords: string[];
  officialDomains: string[];
  guidance: string;
  channelUrl: string;
  phone?: string;
}

export interface MediaInput {
  buffer: Buffer;
  mimeType: string;
  filename?: string;
}

export type ImageInput = MediaInput;
export type AudioInput = MediaInput;

export interface AnalysisInput {
  text?: string;
  image?: ImageInput;
  audio?: AudioInput;
  /** True when the message appears to be forwarded from someone else */
  isForwarded?: boolean;
  /** Skip calling Gemini even if configured (useful for tests or offline mode) */
  skipAI?: boolean;
  /** True when a photo or audio was sent but the provider did not deliver it */
  mediaUnavailable?: boolean;
  /** Signals the channel already found, such as a forged e-mail sender */
  extraSignals?: RiskSignal[];
}

export interface PrivacyReport {
  sanitizedText: string;
  containedSensitiveData: boolean;
  redactedTypes: string[];
}

export interface AIAnalysisOutput {
  riskLevel: RiskLevel;
  confidence: number;
  summary: string;
  detectedInstitution?: string | null;
  signals: Array<{
    title: string;
    explanation: string;
    severity: SignalSeverity;
  }>;
  recommendedActions: string[];
  imageTranscription?: string | null;
  audioTranscription?: string | null;
}

export interface PaymentSummaryItem {
  kind: 'pix_copia_e_cola' | 'boleto';
  crcValid?: boolean;
  recipientName?: string;
  recipientCity?: string;
  amount?: number;
  bankName?: string;
  bankCode?: string;
  pixKeyHint?: string;
  warnings: string[];
  riskPoints: number;
}

export interface AnalysisResult {
  riskLevel: RiskLevel;
  score: number;
  summary: string;
  signals: RiskSignal[];
  urls: UrlFinding[];
  payments: PaymentSummaryItem[];
  officialChannels: OfficialChannel[];
  recommendedActions: string[];
  privacyAlert?: string;
  imageTranscription?: string;
  audioTranscription?: string;
  usedAI: boolean;
  engine: 'hybrid' | 'local' | 'ai_fallback';
  /** True when the AI failed or a photo/audio was not read, so scams may have been missed */
  incomplete?: boolean;
  /** Plain, accessible WhatsApp message ready to send */
  formattedMessage: string;
  /** Ready-to-forward short summary for a trusted family member */
  familyShareMessage: string;
}

export interface IncomingWhatsAppMessage {
  provider: 'meta' | 'evolution' | 'twilio';
  messageId: string;
  from: string;
  senderName?: string;
  text?: string;
  image?: ImageInput;
  audio?: AudioInput;
  /** Deferred image download function when provider sends media ID/URL */
  downloadImage?: () => Promise<ImageInput | undefined>;
  /** Deferred audio download function when provider sends media ID/URL */
  downloadAudio?: () => Promise<AudioInput | undefined>;
  isForwarded?: boolean;
  rawType: 'text' | 'image' | 'audio' | 'unsupported';
}
