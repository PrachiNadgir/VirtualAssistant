const SENSITIVE_KEYS = new Set([
  "password",
  "token",
  "authorization",
  "cookie",
  "api_key",
  "apikey",
  "apiKey",
  "key",
  "secret",
]);

const redact = (value) => {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => {
      const normalizedKey = key.toLowerCase();
      const isSensitive = SENSITIVE_KEYS.has(key) || [...SENSITIVE_KEYS].some((sensitive) => normalizedKey.includes(sensitive));
      return [key, isSensitive ? "[REDACTED]" : redact(item)];
    })
  );
};

const serializeError = (error) => ({
  name: error?.name,
  message: error?.message,
  code: error?.code,
  status: error?.response?.status,
  data: redact(error?.response?.data),
  stack: error?.stack,
});

const log = (level, message, meta = {}) => {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...redact(meta),
  };

  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
};

module.exports = {
  debug: (message, meta) => log("debug", message, meta),
  info: (message, meta) => log("info", message, meta),
  warn: (message, meta) => log("warn", message, meta),
  error: (message, meta) => log("error", message, meta),
  redact,
  serializeError,
};