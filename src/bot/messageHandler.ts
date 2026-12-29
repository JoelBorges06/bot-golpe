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
  formatMediaFailureMessage,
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
    const optIn = ['alertas', 'ativar alertas', 'quero alertas'].includes(cmd);
    const optOut = ['parar', 'sair', 'cancelar alertas', 'parar alertas'].includes(cmd);
    if (optIn || optOut) {
      const store = deps.subscriptionStore;
      if (!store?.isAvailable()) {
        return { kind: 'alerts', replyText: 'Cadastro indisponível. Tente novamente mais tarde.' };
      }
      try {
        if (optIn) store.subscribe(incoming.provider, incoming.from);
        else store.unsubscribe(incoming.provider, incoming.from);
      } catch {
        console.error('[subscriptions] Falha ao salvar alteração.');
        return {
          kind: 'alerts',
          replyText: optIn
            ? 'Não consegui ativar os alertas. Envie ALERTAS novamente mais tarde.'
            : 'Pausei os alertas, mas eles podem voltar se o sistema reiniciar. Envie PARAR novamente mais tarde para confirmar o cancelamento.',
        };
      }
      return { kind: 'alerts', replyText: optIn ? formatAlertsOptInMessage() : formatAlertsOptOutMessage() };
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

    // A forwarded text is someone else's story, often the scam itself ("fiz um Pix errado...")
    const emergency = incoming.isForwarded ? null : detectEmergency(trimmedText);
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

  const mediaUnavailable =
    (!image && Boolean(incoming.downloadImage)) || (!audio && Boolean(incoming.downloadAudio));
  if (mediaUnavailable && !trimmedText) {
    return { kind: 'unsupported', replyText: formatMediaFailureMessage() };
  }

  const analysis = await analyzeMessage(
    {
      text: trimmedText || undefined,
      image,
      audio,
      mediaUnavailable,
      isForwarded: incoming.isForwarded,
    },
    { geminiConfig: deps.geminiConfig }
  );

  // Many older adults ask for help by voice. A forwarded audio is someone else talking.
  if (analysis.audioTranscription && !incoming.isForwarded) {
    const emergency = detectEmergency(analysis.audioTranscription);
    if (emergency) return { kind: 'emergency', analysis, replyText: formatEmergencyMessage(emergency) };
  }

  return {
    kind: 'analysis',
    analysis,
    replyText: analysis.formattedMessage,
  };
}
