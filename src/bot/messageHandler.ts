import {
  formatAlertMessage,
  formatAlertsOptInMessage,
  formatAlertsOptOutMessage,
  formatFamilyGuideMessage,
  getTipOfDay,
} from '../core/alerts.js';
import { analyzeMessage } from '../core/analyzer.js';
import { detectEmergency, formatEmergencyMessage } from '../core/emergency.js';
import {
  formatThankYouMessage,
  formatUnsupportedMessage,
  formatWelcomeMessage,
} from '../core/formatter.js';
import { isGreetingOrHelp, isThankYouOnly } from '../core/heuristics.js';
import type { AnalysisResult, IncomingWhatsAppMessage } from '../core/types.js';
import type { GeminiConfig } from '../core/geminiAnalyzer.js';
import type { AlertSubscriptionStore } from './subscriptionStore.js';

export interface BotHandleOutput {
  replyText: string;
  analysis?: AnalysisResult;
  kind: 'welcome' | 'thanks' | 'emergency' | 'alerts' | 'tip' | 'family' | 'unsupported' | 'analysis';
}

export interface HandleMessageDeps {
  geminiConfig?: GeminiConfig;
  subscriptionStore?: AlertSubscriptionStore;
}

function normalizeCommand(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[!?.,;:]+$/g, '');
}

export async function handleIncomingMessage(
  incoming: IncomingWhatsAppMessage,
  deps: HandleMessageDeps = {}
): Promise<BotHandleOutput> {
  if (incoming.rawType === 'unsupported') {
    return {
      kind: 'unsupported',
      replyText: formatUnsupportedMessage(),
    };
  }

  const trimmedText = (incoming.text ?? '').trim();

  // Only treat as greeting/thanks/emergency when there is no media attached
  if (incoming.rawType === 'text' && !incoming.image && !incoming.audio) {
    if (isThankYouOnly(trimmedText)) {
      return {
        kind: 'thanks',
        replyText: formatThankYouMessage(),
      };
    }

    if (isGreetingOrHelp(trimmedText)) {
      return {
        kind: 'welcome',
        replyText: formatWelcomeMessage(),
      };
    }

    const cmd = normalizeCommand(trimmedText);
    if (cmd === 'alertas' || cmd === 'ativar alertas' || cmd === 'quero alertas') {
      deps.subscriptionStore?.subscribe(incoming.provider, incoming.from);
      return {
        kind: 'alerts',
        replyText: formatAlertsOptInMessage(),
      };
    }

    if (cmd === 'parar' || cmd === 'sair' || cmd === 'cancelar alertas' || cmd === 'parar alertas') {
      deps.subscriptionStore?.unsubscribe(incoming.provider, incoming.from);
      return {
        kind: 'alerts',
        replyText: formatAlertsOptOutMessage(),
      };
    }

    if (cmd === 'dica' || cmd === 'dica do dia' || cmd === 'dica de hoje') {
      return {
        kind: 'tip',
        replyText: formatAlertMessage(getTipOfDay()),
      };
    }

    if (cmd === 'familiar' || cmd === 'familia' || cmd === 'avisar familiar') {
      return {
        kind: 'family',
        replyText: formatFamilyGuideMessage(),
      };
    }

    const emergency = detectEmergency(trimmedText);
    if (emergency) {
      return {
        kind: 'emergency',
        replyText: formatEmergencyMessage(emergency),
      };
    }
  }

  let image = incoming.image;
  if (!image && incoming.downloadImage) {
    try {
      image = await incoming.downloadImage();
    } catch (error) {
      console.warn(
        `[bot] Não foi possível baixar a imagem do provedor ${incoming.provider}:`,
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  let audio = incoming.audio;
  if (!audio && incoming.downloadAudio) {
    try {
      audio = await incoming.downloadAudio();
    } catch (error) {
      console.warn(
        `[bot] Não foi possível baixar o áudio do provedor ${incoming.provider}:`,
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  const analysis = await analyzeMessage(
    {
      text: trimmedText || undefined,
      image,
      audio,
      isForwarded: incoming.isForwarded,
    },
    { geminiConfig: deps.geminiConfig }
  );

  return {
    kind: 'analysis',
    analysis,
    replyText: analysis.formattedMessage,
  };
}
