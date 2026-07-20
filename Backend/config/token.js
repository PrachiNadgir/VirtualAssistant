const jwt = require("jsonwebtoken");
const logger = require("../utils/logger");

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV !== "production") return "virtual-assistant-local-secret";
  throw new Error("JWT_SECRET is missing");
};

const gentoken = (userId) => {
  logger.info("JWT generation started", { userId });
  try {
    const token = jwt.sign({ userId }, getJwtSecret(), { expiresIn: "24h" });
    logger.info("JWT generation completed", { userId });
    return token;
  } catch (error) {
    logger.error("JWT generation failed", { userId, error: logger.serializeError(error) });
    return null;
  }
};

module.exports = gentoken;