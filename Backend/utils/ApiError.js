class ApiError extends Error {
  constructor(statusCode, error, details) {
    super(error);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.error = error;
    this.details = details;
    Error.captureStackTrace?.(this, ApiError);
  }
}

module.exports = ApiError;