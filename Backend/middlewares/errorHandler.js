const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  const statusCode = error instanceof ApiError ? error.statusCode : error.statusCode || error.status || 500;
  const isServerError = statusCode >= 500;

  logger.error("Request failed", {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    error: logger.serializeError(error),
  });

  return res.status(statusCode).json({
    success: false,
    error: error.error || (isServerError ? "Internal server error" : error.message),
    message: error.message || error.error || "Request failed",
    details: error.details || (isServerError ? undefined : error.message),
    timestamp: new Date().toISOString(),
  });
};

module.exports = errorHandler;