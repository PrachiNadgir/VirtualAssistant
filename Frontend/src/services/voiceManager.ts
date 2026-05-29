export type VoiceMode = 'auto' | 'male' | 'female';

export type VoiceProfile = {
  mode: VoiceMode;
  label: string;
  description: string;
  hints: RegExp[];
};

export type BrowserVoice = SpeechSynthesisVoice;

export const VOICE_PROFILES: Record<VoiceMode, VoiceProfile> = {
  auto: {
    mode: 'auto',
    label: 'Auto',
    description: 'Automatically choose the best available system voice.',
    hints: [],
  },
  male: {
    mode: 'male',
    label: 'Male AI',
    description: 'Deep, calm, Jarvis-style voice.',
    hints: [/david/i, /guy/i, /mark/i, /male/i, /alex/i, /daniel/i, /thomas/i, /jorge/i],
  },
  female: {
    mode: 'female',
    label: 'Female AI',
    description: 'Soft, futuristic, assistant-style voice.',
    hints: [/jenny/i, /aria/i, /sonia/i, /female/i, /samantha/i, /karen/i, /olivia/i, /zira/i],
  },
};

const FALLBACK_EN_HINTS = [/en-?us/i, /en-?in/i, /en-?gb/i, /en/i];

function scoreVoice(voice: BrowserVoice, profile: VoiceProfile) {
  const name = voice.name || '';
  const lang = voice.lang || '';
  let score = 0;

  for (const hint of profile.hints) {
    if (hint.test(name) || hint.test(lang)) {
      score += 10;
    }
  }

  if (profile.mode !== 'auto' && /neural|natural|premium/i.test(name)) {
    score += 3;
  }

  if (/en/i.test(lang)) {
    score += 2;
  }

  if (profile.mode === 'auto') {
    score += FALLBACK_EN_HINTS.some((hint) => hint.test(name) || hint.test(lang)) ? 2 : 0;
  }

  return score;
}

export function getBrowserVoices(): BrowserVoice[] {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    return [];
  }
  return window.speechSynthesis.getVoices() || [];
}

export function pickVoiceForMode(voices: BrowserVoice[], mode: VoiceMode, preferredName?: string | null) {
  if (!voices.length) {
    return null;
  }

  if (preferredName) {
    const explicit = voices.find((voice) => voice.name === preferredName) || null;
    if (explicit) {
      return explicit;
    }
  }

  const profile = VOICE_PROFILES[mode] || VOICE_PROFILES.auto;
  const ranked = voices
    .map((voice) => ({ voice, score: scoreVoice(voice, profile) }))
    .sort((a, b) => b.score - a.score);

  const best = ranked.find((entry) => entry.score > 0)?.voice || null;
  if (best) {
    return best;
  }

  return voices.find((voice) => /en/i.test(voice.lang)) || voices[0] || null;
}

export function getVoiceLabel(mode: VoiceMode, activeVoiceName?: string | null) {
  if (mode === 'auto') {
    return activeVoiceName ? `Auto · ${activeVoiceName}` : 'Auto';
  }
  return VOICE_PROFILES[mode].label;
}

export function getVoiceSummary(voice: BrowserVoice | null) {
  if (!voice) {
    return 'System voice';
  }

  return `${voice.name} (${voice.lang || 'unknown'})`;
}

export function getVoiceModeOptions() {
  return Object.values(VOICE_PROFILES).map((profile) => ({
    value: profile.mode,
    label: profile.label,
    description: profile.description,
  }));
}

export function getVoiceFallbackMode(preferredMode: VoiceMode): VoiceMode {
  if (preferredMode === 'male' || preferredMode === 'female') {
    return preferredMode;
  }
  return 'auto';
}
