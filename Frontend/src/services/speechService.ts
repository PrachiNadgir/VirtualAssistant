import { getBrowserVoices, getVoiceFallbackMode, getVoiceSummary, pickVoiceForMode, type VoiceMode } from './voiceManager';

export type SpeechServiceOptions = {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
  onVoiceChange?: (summary: string) => void;
};

export type SpeakOptions = {
  interrupt?: boolean;
  voiceMode?: VoiceMode;
  voiceName?: string | null;
  rate?: number;
  pitch?: number;
  lang?: string;
};

export function createSpeechService(options: SpeechServiceOptions = {}) {
  const supported = typeof window !== 'undefined' && Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
  const synth = supported ? window.speechSynthesis : null;
  const state = {
    voiceMode: getVoiceFallbackMode('auto'),
    voiceName: null as string | null,
    activeVoiceSummary: 'System voice',
  };

  function refreshVoiceSummary(voiceMode: VoiceMode | undefined, voiceName: string | null | undefined) {
    const voices = getBrowserVoices();
    const activeVoice = pickVoiceForMode(voices, voiceMode || state.voiceMode, voiceName ?? state.voiceName);
    state.activeVoiceSummary = getVoiceSummary(activeVoice);
    options.onVoiceChange?.(state.activeVoiceSummary);
    return activeVoice;
  }

  function setVoiceMode(voiceMode: VoiceMode) {
    state.voiceMode = getVoiceFallbackMode(voiceMode);
    const active = refreshVoiceSummary(state.voiceMode, state.voiceName);
    return active;
  }

  function setVoiceName(voiceName: string | null) {
    state.voiceName = voiceName;
    const active = refreshVoiceSummary(state.voiceMode, voiceName);
    return active;
  }

  function cancel() {
    if (!synth) {
      return;
    }

    try {
      synth.cancel();
    } catch (error) {
      options.onError?.('Browser speech synthesis error: unable to cancel audio.');
    }
  }

  function speak(text: string, speakOptions: SpeakOptions = {}) {
    return new Promise<boolean>((resolve) => {
      if (!synth) {
        options.onError?.('Browser speech synthesis is not available in this browser.');
        resolve(false);
        return;
      }

      const content = String(text || '').trim();
      if (!content) {
        resolve(false);
        return;
      }

      try {
        const utterance = new SpeechSynthesisUtterance(content);
        const activeMode = speakOptions.voiceMode || state.voiceMode;
        const activeVoiceName = speakOptions.voiceName ?? state.voiceName;
        const selectedVoice = pickVoiceForMode(getBrowserVoices(), activeMode, activeVoiceName);

        if (speakOptions.interrupt !== false) {
          synth.cancel();
        }

        utterance.lang = speakOptions.lang || selectedVoice?.lang || 'en-IN';
        utterance.rate = speakOptions.rate || 1.03;
        utterance.pitch = speakOptions.pitch || 1.08;
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }

        utterance.onstart = () => options.onStart?.();
        utterance.onend = () => {
          options.onEnd?.();
          resolve(true);
        };
        utterance.onerror = (event) => {
          options.onError?.(`Browser speech synthesis error: ${event.error || 'unknown'}.`);
          options.onEnd?.();
          resolve(false);
        };

        synth.speak(utterance);
        refreshVoiceSummary(activeMode, activeVoiceName);
      } catch (error) {
        options.onError?.('Browser speech synthesis error: failed to speak the provided text.');
        options.onEnd?.();
        resolve(false);
      }
    });
  }

  function primeVoices() {
    const active = refreshVoiceSummary(state.voiceMode, state.voiceName);
    return active;
  }

  return {
    supported,
    getActiveVoiceSummary: () => state.activeVoiceSummary,
    getState: () => ({ ...state }),
    setVoiceMode,
    setVoiceName,
    primeVoices,
    cancel,
    speak,
    refreshVoiceSummary,
  };
}
