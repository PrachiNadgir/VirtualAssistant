export type TranscriptPayload = {
  transcript: string;
  confidence?: number;
};

export type MicServiceOptions = {
  onStart?: () => void;
  onEnd?: () => void;
  onTranscript?: (payload: TranscriptPayload) => void;
  onInterimTranscript?: (transcript: string) => void;
  onError?: (message: string) => void;
  onPermissionChange?: (state: 'granted' | 'denied' | 'prompt' | 'unknown') => void;
  autoRestart?: boolean;
};

export function createMicService(options: MicServiceOptions = {}) {
  const RecognitionCtor = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const supported = Boolean(RecognitionCtor);
  let recognition: SpeechRecognition | null = null;
  let listening = false;
  let restartTimer: number | null = null;
  let active = false;
  let autoRestartEnabled = Boolean(options.autoRestart);

  function emitPermission() {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
      options.onPermissionChange?.('unknown');
      return;
    }

    navigator.permissions
      .query({ name: 'microphone' as PermissionName })
      .then((result) => {
        options.onPermissionChange?.(result.state as 'granted' | 'denied' | 'prompt');
      })
      .catch(() => {
        options.onPermissionChange?.('unknown');
      });
  }

  function ensureRecognition() {
    if (!supported || recognition) {
      return recognition;
    }

    const instance = new RecognitionCtor();
    instance.lang = 'en-US';
    instance.continuous = false;
    instance.interimResults = true;
    instance.maxAlternatives = 1;

    instance.onstart = () => {
      listening = true;
      active = true;
      options.onStart?.();
      emitPermission();
    };

    instance.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript?.trim() || '';
        if (result.isFinal) {
          finalTranscript = transcript;
        } else {
          interimTranscript = transcript;
        }
      }

      if (interimTranscript) {
        options.onInterimTranscript?.(interimTranscript);
      }

      if (finalTranscript) {
        const confidence = event.results[event.results.length - 1]?.[0]?.confidence;
        options.onTranscript?.({ transcript: finalTranscript, confidence });
      }
    };

    instance.onerror = (event) => {
      const errorName = event.error || 'unknown';

      if (errorName === 'no-speech' || errorName === 'aborted') {
        active = false;
        listening = false;
        options.onEnd?.();
        return;
      }

      if (errorName === 'not-allowed' || errorName === 'service-not-allowed') {
        options.onPermissionChange?.('denied');
      }
      options.onError?.(`Microphone permission or speech recognition error: ${errorName}.`);
      active = false;
      listening = false;
    };

    instance.onend = () => {
      listening = false;
      active = false;
      options.onEnd?.();
      if (autoRestartEnabled) {
        if (restartTimer) {
          window.clearTimeout(restartTimer);
        }
        restartTimer = window.setTimeout(() => {
          if (!active) {
            try {
              instance.start();
            } catch {
              /* ignore restart failures */
            }
          }
        }, 240);
      }
    };

    recognition = instance;
    return recognition;
  }

  function start() {
    if (!supported) {
      options.onError?.('Microphone permissions unavailable because browser speech recognition is not supported.');
      return false;
    }

    const instance = ensureRecognition();
    if (!instance || listening) {
      return false;
    }

    try {
      instance.start();
      return true;
    } catch (error) {
      options.onError?.('Microphone permissions error: speech recognition could not start.');
      return false;
    }
  }

  function stop() {
    if (!recognition) {
      return;
    }

    autoRestartEnabled = false;
    try {
      recognition.stop();
    } catch {
      /* ignore */
    }
    active = false;
    listening = false;
    if (restartTimer) {
      window.clearTimeout(restartTimer);
      restartTimer = null;
    }
  }

  function cancel() {
    if (!recognition) {
      return;
    }

    autoRestartEnabled = false;
    try {
      recognition.abort();
    } catch {
      stop();
    }
  }

  function setAutoRestart(enabled: boolean) {
    autoRestartEnabled = enabled;
  }

  return {
    supported,
    isListening: () => listening,
    start,
    stop,
    cancel,
    setAutoRestart,
    emitPermission,
    ensureRecognition,
  };
}
