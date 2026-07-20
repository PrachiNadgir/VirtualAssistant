const logger = require("../utils/logger");

const requestLogger = (req, res, next) => {
  const startedAt = Date.now();

  logger.info("Request received", {
    method: req.method,
    path: req.originalUrl,
    body: req.body,
    query: req.query,
  });

  res.on("finish", () => {
    logger.info("Response sent", {
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });

  next();
};

module.exports = requestLogger;