const mongoose = require("mongoose");
const os = require("os");
const logger = require("../utils/logger");

const DEFAULT_DB_NAME = "virtualassistant";

const maskPassword = (uri) => {
  try {
    return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:]+:)([^@]+)(@)/, "$1*****$3");
  } catch (e) {
    return "<sanitization_failed>";
  }
};

const parseAndEnsureDb = (rawUri) => {
  try {
    const parsed = new URL(rawUri);

    // extract pieces
    const username = parsed.username || null;
    const password = parsed.password || null;
    const host = parsed.hostname || parsed.host || null;
    let dbName = (parsed.pathname || "").replace(/^\//, "");

    if (!dbName) {
      parsed.pathname = `/${DEFAULT_DB_NAME}`;
      dbName = DEFAULT_DB_NAME;
    }

    return {
      uri: parsed.toString(),
      username,
      password,
      host,
      dbName,
    };
  } catch (error) {
    // If URL parsing fails, return original and let mongoose/driver fail with clear error
    return { uri: rawUri, username: null, password: null, host: null, dbName: null };
  }
};

const detectErrorCategory = (error) => {
  const msg = (error && (error.message || "")) + "";
  if (/authentication|auth/i.test(msg) || /Auth/i.test(error && error.name)) return "AUTHENTICATION";
  if (/querySrv|SRV|ENOTFOUND|ENODATA|EAI_AGAIN/i.test(msg)) return "SRV/DNS";
  if (/ECONNREFUSED|ETIMEDOUT|ENETUNREACH|ECONNRESET/i.test(msg)) return "NETWORK";
  if (/certificate|tls|SSL|self signed certificate|ERR_TLS/i.test(msg)) return "TLS/SSL";
  if (/IP|whitelist|allowed to access|not authorized|access denied/i.test(msg)) return "IP_WHITELIST";
  return "UNKNOWN";
};

const defaultOptions = {
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  family: 4,
  maxPoolSize: 10,
};

/**
 * connectDB: robust mongoose connection with retries, diagnostics and sanitized logging
 * returns: Promise<boolean>
 */
const connectDB = async (opts = {}) => {
  const rawUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  logger.info("MongoDB connection check", { hasMongoUri: Boolean(rawUri) });

  if (!rawUri) {
    logger.warn("MongoDB connection skipped", { reason: "MONGODB_URI is missing" });
    return false;
  }

  // Ensure dotenv ran earlier (best-effort check)
  if (!process.env.NODE_ENV) {
    logger.warn("NODE_ENV not set; assuming development");
  }

  // parse and ensure database name
  const parsed = parseAndEnsureDb(rawUri);
  const sanitized = maskPassword(parsed.uri || rawUri);

  // show sanitized info
  logger.info("MongoDB connect attempt", {
    uri: sanitized,
    hostname: parsed.host || "<unknown>",
    database: parsed.dbName || "<unknown>",
    username: parsed.username || "<unknown>",
  });

  // log whether proxy environment variables are present (do not log their values)
  const proxyEnv = {
    httpProxy: Boolean(process.env.HTTP_PROXY || process.env.http_proxy),
    httpsProxy: Boolean(process.env.HTTPS_PROXY || process.env.https_proxy),
    noProxy: Boolean(process.env.NO_PROXY || process.env.no_proxy),
  };
  logger.info("Proxy environment presence", { proxyEnv });

  // enable debug in non-production
  const isProd = process.env.NODE_ENV === "production";
  mongoose.set("debug", !isProd);

  const connectOptions = Object.assign({}, defaultOptions, opts);
  logger.info("MongoDB connection options", { options: connectOptions });

  const maxAttempts = Number(process.env.MONGO_CONNECT_RETRIES || 5);
  const baseDelay = 1000;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      logger.info("MongoDB connection started", { attempt });
      await mongoose.connect(parsed.uri || rawUri, connectOptions);
      logger.info("MongoDB connection completed", { readyState: mongoose.connection.readyState });
      return true;
    } catch (error) {
      const category = detectErrorCategory(error);
      logger.error("MongoDB connection attempt failed", {
        attempt,
        category,
        error: logger.serializeError(error),
      });

      // Special handling / hints
      if (category === "AUTHENTICATION") {
        logger.error("Authentication failed. Verify username/password and user database privileges.");
        // authentication errors don't benefit from retrying
        if (isProd) break;
        return false;
      }

      if (category === "SRV/DNS") {
        logger.error("SRV/DNS issue detected. Verify DNS resolution for the Atlas host and local network DNS/proxy settings.");
      }

      if (category === "IP_WHITELIST") {
        logger.error("Connection appears blocked by Atlas IP whitelist. Ensure your IP or 0.0.0.0/0 (for testing) is allowed in Atlas Network Access.");
      }

      if (category === "TLS/SSL") {
        logger.error("TLS/SSL issue detected. Check Node.js root certificates, TLS settings, and any intercepting proxies that may resign TLS.");
      }

      // If final attempt or running in production, break and surface error
      if (attempt === maxAttempts || isProd) break;

      // exponential backoff before retry
      const delay = baseDelay * Math.pow(2, attempt - 1);
      logger.info("Retrying MongoDB connection", { nextAttemptInMs: delay, attempt: attempt + 1 });
      await new Promise((res) => setTimeout(res, delay));
    }
  }

  logger.warn("MongoDB connection failed after retries. Falling back where applicable.");
  return false;
};

module.exports = connectDB;