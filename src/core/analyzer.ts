import { runAIWithRetry } from './aiRetry.js';
import { formatAnalysisMessage, formatFamilyShareMessage } from './formatter.js';
import { analyzeWithGemini, type GeminiConfig } from './geminiAnalyzer.js';
import { runHeuristicAnalysis } from './heuristics.js';
import { DEFAULT_VERIFICATION_CHANNEL, matchOfficialChannels } from './officialChannels.js';
import { analyzePaymentsInText } from './paymentAnalyzer.js';
import { sanitizeSensitiveData } from './privacy.js';
import { analyzeUrlsInText } from './urlAnalyzer.js';
import type {
  AIAnalysisOutput,
  AnalysisInput,
  AnalysisResult,
  PaymentSummaryItem,
  RiskLevel,
  RiskSignal,
} from './types.js';

const RISK_ORDER: Record<RiskLevel, number> = {
  unknown: 0,
  low: 1,
  medium: 2,
  high: 3,
};

function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= 45) return 'high';
  if (score >= 20) return 'medium';
  return 'low';
}

function defaultSummaryForRisk(riskLevel: RiskLevel, signals: RiskSignal[]): string {
  if (riskLevel === 'high') {
    const topTitles = signals
      .filter((s) => s.severity === 'high')
      .slice(0, 2)
      .map((s) => s.title.toLowerCase());
    if (topTitles.length > 0) {
      return `Identifiquei sinais fortes de uma possível fraude, como ${topTitles.join(' e ')}. Recomendo não clicar, não pagar e consultar diretamente o canal oficial.`;
    }
    return 'Identifiquei vários sinais de uma possível fraude. Recomendo não clicar no link, não fazer pagamento e confirmar diretamente no canal oficial.';
  }

  if (riskLevel === 'medium') {
    return 'Essa mensagem tem alguns sinais que merecem desconfiança. Antes de clicar, responder ou pagar qualquer valor, confirme diretamente com a instituição ou com alguém da sua confiança.';
  }

  if (riskLevel === 'low') {
    return 'Não encontrei sinais fortes de golpe neste conteúdo, mas mesmo assim vale confirmar diretamente no site ou aplicativo oficial antes de informar dados ou fazer pagamentos.';
  }

  return 'Não recebi texto ou imagem suficiente para analisar. Envie a mensagem completa, o link ou um print bem legível.';
}

function buildRecommendedActions(riskLevel: RiskLevel, hasSuspiciousUrl: boolean): string[] {
  if (riskLevel === 'high') {
    const actions = [
      hasSuspiciousUrl
        ? 'Não clique no link enviado e não preencha nenhum dado.'
        : 'Não responda à mensagem e não faça nenhum Pix ou pagamento.',
      'Procure o site ou aplicativo oficial por conta própria (sem usar links ou telefones da mensagem).',
      'Se achar necessário, mostre para um filho, neto ou familiar de confiança antes de agir.',
    ];
    return actions;
  }

  if (riskLevel === 'medium') {
    return [
      'Espere e não aja na pressa — mensagens verdadeiras dão tempo para você confirmar.',
      'Abra diretamente o aplicativo oficial da instituição ou ligue para o número atrás do cartão.',
      'Não informe senha nem código que chegar por SMS.',
    ];
  }

  if (riskLevel === 'low') {
    return [
      'Mesmo parecendo comum, desconfie se pedirem dinheiro, senha ou código depois.',
      'Se for sobre banco, benefício ou imposto, confirme no aplicativo oficial.',
    ];
  }

  return ['Encaminhe a mensagem completa, o link ou uma foto legível para eu analisar.'];
}

// Without the AI the rules miss new scams, so a quiet result must not sound like approval
const BASIC_LOW_SUMMARY =
  'Fiz só a verificação básica e não vi sinais conhecidos de golpe. *Isso não garante que a mensagem é verdadeira.*';

const BASIC_LOW_ACTIONS = [
  'Se pedirem dinheiro, senha, código, documento ou para clicar em um link, *não faça* antes de confirmar.',
  'Confirme por ligação, no número que você já tinha, ou no aplicativo oficial.',
];

/** Without the AI many new scams look harmless, so the advice follows what the message is about. */
const BASIC_LOW_TOPICS: Array<[RegExp, string]> = [
  [
    /\b(?:pix|pag(?:ar|ue|a|o|amento)|boleto|deposit\w+|transfer\w+|transfira|dinheiro|taxa|reais)\b|r\$/i,
    'Ela fala de *dinheiro*. Antes de pagar, *ligue para a pessoa ou empresa* no número que você já tinha, não no da mensagem.',
  ],
  [
    /\b(?:senha|c[oó]digo|cpf|cart[aã]o|documento|rg|selfie|biometria|login|cadastro)\b/i,
    'Ela fala de *dados pessoais ou cartão*. *Não passe* senha, código nem foto de documento por mensagem.',
  ],
  [
    /\b(?:link|clique|clicar|acesse|baix(?:e|ar)|instal(?:e|ar)|aplicativo|https?|www)\b/i,
    'Ela fala de *link ou aplicativo*. Não abra pela mensagem: entre você mesmo no site ou na loja oficial.',
  ],
];

function basicLowActions(text: string): string[] {
  const advice = BASIC_LOW_TOPICS.filter(([topic]) => topic.test(text)).map(([, action]) => action);
  return advice.length > 0 ? advice.slice(0, 2) : BASIC_LOW_ACTIONS;
}

const INCOMPLETE_SUMMARY =
  'Não consegui terminar de verificar esta mensagem agora. Ela *pode ser golpe*, mesmo que pareça normal.';

const INCOMPLETE_ACTIONS = [
  'Não pague, não clique e não passe nenhum dado por enquanto.',
  'Ligue para um familiar de confiança e mostre a mensagem antes de decidir.',
  'Envie a mensagem para mim de novo daqui a alguns minutos.',
];

const ILLEGIBLE_ACTIONS = [
  'Não pague, não clique e não passe nenhum dado por enquanto.',
  'Mande de novo mais nítido, ou escreva em poucas palavras o que a mensagem pede.',
  'Se tiver pressa, ligue para um familiar de confiança e mostre a mensagem.',
];

function deduplicateSignals(signals: RiskSignal[]): RiskSignal[] {
  const seen = new Set<string>();
  const sorted = [...signals].sort((a, b) => {
    const sevDiff = { high: 3, medium: 2, low: 1 }[b.severity] - { high: 3, medium: 2, low: 1 }[a.severity];
    if (sevDiff !== 0) return sevDiff;
    return b.weight - a.weight;
  });

  const result: RiskSignal[] = [];
  for (const s of sorted) {
    const key = s.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 28);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(s);
  }
  return result;
}

function inspectPayments(text: string, readFromMedia = false): { summaries: PaymentSummaryItem[]; signals: RiskSignal[] } {
  const findings = (text ? analyzePaymentsInText(text) : []).filter(
    // The AI may misread one digit of a photo; that must not look like a tampered code
    (p) => !readFromMedia || (p.kind === 'pix_copia_e_cola' ? p.crcValid : p.isValidLength && !p.checkDigitsFail)
  );
  const summaries: PaymentSummaryItem[] = findings.map((p) =>
    p.kind === 'pix_copia_e_cola'
      ? {
          kind: p.kind,
          crcValid: p.crcValid,
          recipientName: p.recipientName,
          recipientCity: p.recipientCity,
          amount: p.amount,
          pixKeyHint: p.pixKeyHint,
          warnings: p.warnings,
          riskPoints: p.riskPoints,
        }
      : {
          kind: p.kind,
          amount: p.amount,
          bankCode: p.bankCode,
          bankName: p.bankName,
          warnings: p.warnings,
          riskPoints: p.riskPoints,
        }
  );
  const signals: RiskSignal[] = [];
  for (const p of findings) {
    if (p.riskPoints > 0 && p.warnings.length > 0) {
      signals.push({
        code: `payment_${p.kind}`,
        category: 'payment',
        severity: p.riskPoints >= 35 ? 'high' : p.riskPoints >= 20 ? 'medium' : 'low',
        weight: Math.min(p.riskPoints, 48),
        title: p.kind === 'pix_copia_e_cola' ? 'Alerta no código Pix Copia e Cola' : 'Alerta na linha digitável do boleto',
        explanation: p.warnings[0] ?? 'Confira com cuidado o nome do recebedor antes de pagar.',
        source: 'local',
      });
    }
  }
  return { summaries, signals };
}

export interface AnalyzeOptions {
  geminiConfig?: GeminiConfig;
  aiRunner?: typeof analyzeWithGemini;
  /** First wait between AI attempts; tests use 0 */
  aiRetryDelayMs?: number;
}

export async function analyzeMessage(
  input: AnalysisInput,
  options: AnalyzeOptions = {}
): Promise<AnalysisResult> {
  const rawText = (input.text ?? '').trim();
  const hasImage = Boolean(input.image);
  const hasAudio = Boolean(input.audio);

  if (!rawText && !hasImage && !hasAudio) {
    const emptyResult: AnalysisResult = {
      riskLevel: 'unknown',
      score: 0,
      summary: defaultSummaryForRisk('unknown', []),
      signals: [],
      urls: [],
      payments: [],
      officialChannels: [],
      recommendedActions: buildRecommendedActions('unknown', false),
      usedAI: false,
      engine: 'local',
      formattedMessage: '',
      familyShareMessage: '',
    };
    emptyResult.formattedMessage = formatAnalysisMessage(emptyResult);
    emptyResult.familyShareMessage = formatFamilyShareMessage(emptyResult);
    return emptyResult;
  }

  // Step 1: Scrub accidentally shared sensitive data before external processing
  const privacy = sanitizeSensitiveData(rawText);
  const privacyAlert = privacy.containedSensitiveData
    ? `Notei que esta mensagem pode conter ${privacy.redactedTypes.join(', ')}. Por segurança, eu protegi esses dados na análise. Nunca envie senhas, CPF, códigos ou número de cartão por mensagem.`
    : undefined;

  // Step 2: URL inspection, Pix/Boleto inspection & local heuristic analysis
  const urls = rawText ? analyzeUrlsInText(rawText) : [];
  const typedPayments = inspectPayments(rawText);
  const paymentSummaries = [...typedPayments.summaries];
  const localSignals = rawText ? runHeuristicAnalysis(rawText, urls) : [];

  localSignals.push(...(input.extraSignals ?? []));

  localSignals.push(...typedPayments.signals);

  const localScore = Math.min(
    100,
    localSignals.reduce((acc, s) => acc + s.weight, 0)
  );
  const localRiskLevel: RiskLevel = rawText ? scoreToRiskLevel(localScore) : 'unknown';

  // Step 3: Optional hybrid AI analysis (Gemini) — essential for images & subtle scams
  let aiResult: AIAnalysisOutput | null = null;
  let engine: AnalysisResult['engine'] = 'local';
  const geminiCfg = options.geminiConfig;
  const runAI = options.aiRunner ?? analyzeWithGemini;

  if (!input.skipAI && geminiCfg?.apiKey?.trim()) {
    try {
      const suspiciousUrls = urls.filter((u) => !u.isOfficial && u.riskPoints > 0).map((u) => sanitizeSensitiveData(u.raw).sanitizedText);
      aiResult = await runAIWithRetry(
        runAI,
        {
          sanitizedText: privacy.sanitizedText,
          image: input.image,
          audio: input.audio,
          localSignalTitles: localSignals.map((s) => s.title),
          suspiciousUrls,
        },
        geminiCfg,
        options.aiRetryDelayMs
      );
      engine = 'hybrid';
    } catch (error) {
      // Fallback gracefully — elderly user still gets local safety analysis
      console.warn('[analyzer] Falha ao consultar Gemini; usando apenas motor local.', error instanceof Error ? error.message : String(error));
      engine = 'ai_fallback';
    }
  }

  // A caption alone says nothing about a photo or audio that nobody could read
  const unreadMedia = (hasImage || hasAudio || Boolean(input.mediaUnavailable)) && Boolean(rawText) && !aiResult;
  // The AI answered, but could not read the photo or hear the audio
  const illegibleMedia = (hasImage || hasAudio) && aiResult?.riskLevel === 'unknown';
  const incomplete = engine === 'ai_fallback' || unreadMedia || illegibleMedia;

  // Step 4: If AI transcribed text from an image or audio, run local URL + heuristic checks on the transcript too!
  let combinedTextForMatching = privacy.sanitizedText;
  let mergedUrls = [...urls];
  let mergedLocalSignals = [...localSignals];

  const aiTranscripts = [aiResult?.imageTranscription, aiResult?.audioTranscription].filter(Boolean) as string[];
  if (aiTranscripts.length > 0) {
    const transcriptCombined = aiTranscripts.join('\n');
    combinedTextForMatching = `${combinedTextForMatching}\n${transcriptCombined}`.trim();
    const mediaUrls = analyzeUrlsInText(transcriptCombined);
    const existingNorms = new Set(mergedUrls.map((u) => u.normalized));
    for (const u of mediaUrls) {
      if (!existingNorms.has(u.normalized)) {
        mergedUrls.push(u);
      }
    }
    // A request can start in the caption and continue in the screenshot or audio.
    const mediaLocalSignals = runHeuristicAnalysis(combinedTextForMatching, mediaUrls);
    // A Pix code or boleto photographed on a screen deserves the same check as a pasted one
    const mediaPayments = inspectPayments(transcriptCombined, true);
    paymentSummaries.push(...mediaPayments.summaries.filter((p) => !paymentSummaries.some((known) => known.kind === p.kind)));
    mediaLocalSignals.push(...mediaPayments.signals);
    const existingCodes = new Set(mergedLocalSignals.map((s) => s.code));
    for (const s of mediaLocalSignals) {
      if (!existingCodes.has(s.code)) {
        mergedLocalSignals.push(s);
      }
    }
  }

  const effectiveLocalScore = Math.min(
    100,
    mergedLocalSignals.reduce((acc, s) => acc + s.weight, 0)
  );
  const effectiveLocalRisk: RiskLevel =
    mergedLocalSignals.length > 0 || (rawText && !aiResult)
      ? scoreToRiskLevel(effectiveLocalScore)
      : localRiskLevel;

  // Step 5: Safety floor fusion — AI can raise risk or clarify context,
  // but cannot downgrade clear high-risk fraud signals detected locally!
  let finalRiskLevel: RiskLevel = effectiveLocalRisk;
  let finalScore = effectiveLocalScore;

  if (aiResult) {
    if (RISK_ORDER[aiResult.riskLevel] >= RISK_ORDER[effectiveLocalRisk]) {
      finalRiskLevel = aiResult.riskLevel;
    } else if (effectiveLocalRisk === 'high') {
      finalRiskLevel = 'high';
    } else if (effectiveLocalRisk === 'medium' && aiResult.riskLevel === 'low') {
      finalRiskLevel = 'medium';
    }

    const aiBaseScore =
      aiResult.riskLevel === 'high'
        ? 75
        : aiResult.riskLevel === 'medium'
          ? 40
          : aiResult.riskLevel === 'low'
            ? 10
            : 0;
    finalScore = Math.min(100, Math.max(effectiveLocalScore, Math.round(aiBaseScore * (0.6 + 0.4 * aiResult.confidence))));
  }

  // Local rules miss subtle scams, so without the AI "low" would be false reassurance
  if (incomplete && finalRiskLevel === 'low') {
    finalRiskLevel = 'unknown';
  }
  const inconclusive = incomplete && finalRiskLevel === 'unknown';
  const basicLow = engine === 'local' && finalRiskLevel === 'low';

  // Image or audio without AI configured -> honestly inform user
  if ((hasImage || hasAudio) && !rawText && !aiResult) {
    const mediaOnlyLocal: AnalysisResult = {
      riskLevel: 'unknown',
      score: 0,
      summary: incomplete
        ? `Recebi ${hasAudio ? 'seu áudio' : 'sua imagem'}, mas não consegui verificar agora. *Pode ser golpe*, mesmo que pareça normal.`
        : hasAudio
        ? 'Recebi seu áudio, mas no momento a escuta automática de áudios está desativada. Se puder, escreva em poucas palavras o que falaram no áudio (ou mande um print) que eu analiso agora mesmo para você!'
        : 'Recebi sua imagem, mas no momento a leitura automática de fotos está desativada. Se puder, escreva ou copie o texto da mensagem (ou o link) aqui que eu analiso agora mesmo para você!',
      signals: [],
      urls: [],
      payments: [],
      officialChannels: [DEFAULT_VERIFICATION_CHANNEL],
      recommendedActions: incomplete ? INCOMPLETE_ACTIONS : [
        hasAudio
          ? 'Se o áudio pediu Pix, dinheiro urgente, senha ou código, não faça antes de confirmar por ligação para o número antigo da pessoa.'
          : 'Se a imagem tiver um link ou texto pedindo pagamento, não clique e não pague.',
        'Escreva aqui o que disseram para eu verificar com você.',
      ],
      privacyAlert,
      usedAI: false,
      engine,
      incomplete,
      formattedMessage: '',
      familyShareMessage: '',
    };
    mediaOnlyLocal.formattedMessage = formatAnalysisMessage(mediaOnlyLocal);
    mediaOnlyLocal.familyShareMessage = formatFamilyShareMessage(mediaOnlyLocal);
    return mediaOnlyLocal;
  }

  const aiSignals: RiskSignal[] = (aiResult?.signals ?? []).map((s, idx) => ({
    code: `ai_signal_${idx}`,
    category: 'ai_finding',
    severity: s.severity,
    weight: s.severity === 'high' ? 30 : s.severity === 'medium' ? 18 : 8,
    title: s.title,
    explanation: s.explanation,
    source: 'ai',
  }));

  // Prefer AI's natural signals only when supplemented with high-severity local signals
  const finalSignals = deduplicateSignals(
    aiResult && aiSignals.length > 0
      ? [...mergedLocalSignals.filter((s) => s.severity === 'high' || s.source === 'url'), ...aiSignals, ...mergedLocalSignals]
      : mergedLocalSignals
  ).slice(0, 4);

  const extraNames = [
    ...(aiResult?.detectedInstitution ? [aiResult.detectedInstitution] : []),
    ...mergedUrls.filter((u) => u.impersonatedBrand).map((u) => u.impersonatedBrand as string),
  ];
  const matchedChannels = matchOfficialChannels(combinedTextForMatching, extraNames);
  const officialChannels =
    matchedChannels.length > 0
      ? matchedChannels
      : finalRiskLevel === 'high' || finalRiskLevel === 'medium'
        ? [DEFAULT_VERIFICATION_CHANNEL]
        : [];

  const hasSuspiciousUrl = mergedUrls.some((u) => !u.isOfficial && u.riskPoints > 0);
  const summary = inconclusive
    ? illegibleMedia
      ? `Não consegui ${hasAudio ? 'entender o áudio' : 'ler a foto'} que você mandou. *Pode ser golpe*, mesmo que pareça normal.`
      : INCOMPLETE_SUMMARY
    : basicLow
    ? BASIC_LOW_SUMMARY
    : aiResult?.summary && RISK_ORDER[aiResult.riskLevel] >= RISK_ORDER[finalRiskLevel]
    ? aiResult.summary
    : defaultSummaryForRisk(finalRiskLevel, finalSignals);

  const recommendedActions = inconclusive
    ? illegibleMedia ? ILLEGIBLE_ACTIONS : INCOMPLETE_ACTIONS
    : basicLow
    ? basicLowActions(combinedTextForMatching)
    : aiResult?.recommendedActions && aiResult.recommendedActions.length > 0 && aiResult.riskLevel === finalRiskLevel
      ? aiResult.recommendedActions
      : buildRecommendedActions(finalRiskLevel, hasSuspiciousUrl);

  const result: AnalysisResult = {
    riskLevel: finalRiskLevel,
    score: finalScore,
    summary,
    signals: finalSignals,
    urls: mergedUrls,
    payments: paymentSummaries,
    officialChannels,
    recommendedActions,
    privacyAlert,
    imageTranscription: aiResult?.imageTranscription ?? undefined,
    audioTranscription: aiResult?.audioTranscription ?? undefined,
    usedAI: Boolean(aiResult),
    engine,
    incomplete,
    formattedMessage: '',
    familyShareMessage: '',
  };

  result.formattedMessage = formatAnalysisMessage(result);
  result.familyShareMessage = formatFamilyShareMessage(result);
  return result;
}
