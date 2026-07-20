const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV !== "production") return "virtual-assistant-local-secret";
  throw new ApiError(500, "JWT_SECRET is missing", "Set JWT_SECRET in the backend environment");
};

const isAuth = (req, res, next) => {
  logger.info("Auth middleware started", { path: req.originalUrl, hasToken: Boolean(req.cookies?.token) });

  try {
    const token = req.cookies?.token;
    if (!token) {
      throw new ApiError(401, "Unauthorized", "Authentication cookie token is missing");
    }

    const decoded = jwt.verify(token, getJwtSecret());
    req.userId = decoded.userId;
    logger.info("Auth middleware completed", { userId: req.userId, path: req.originalUrl });
    return next();
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    return next(new ApiError(401, "Invalid or expired token", error.message));
  }
};

module.exports = isAuth;