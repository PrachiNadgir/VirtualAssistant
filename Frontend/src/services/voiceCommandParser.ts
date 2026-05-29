export type ParsedVoiceCommand = {
  raw: string;
  clauses: string[];
};

const CONNECTOR_PATTERNS = [
  /\band then\b/gi,
  /\bthen\b/gi,
  /\band\b/gi,
  /\balso\b/gi,
  /\bafter that\b/gi,
];

const NORMALIZE_SPACES = /\s+/g;

export function splitVoiceCommand(command: string): string[] {
  const cleaned = String(command || "").trim();
  if (!cleaned) {
    return [];
  }

  const sentences = cleaned
    .split(/[.!?]+/g)
    .map((part) => part.trim())
    .filter(Boolean);

  const expanded = sentences.length ? sentences : [cleaned];
  const clauses = expanded.flatMap((sentence) => {
    let parts = [sentence];

    for (const pattern of CONNECTOR_PATTERNS) {
      parts = parts.flatMap((part) => part.split(pattern));
    }

    return parts
      .map((part) => part.replace(NORMALIZE_SPACES, " ").trim())
      .filter(Boolean);
  });

  return clauses;
}

export function parseVoiceCommand(command: string): ParsedVoiceCommand {
  return {
    raw: String(command || "").trim(),
    clauses: splitVoiceCommand(command),
  };
}
