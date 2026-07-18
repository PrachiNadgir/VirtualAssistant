const jwt = require("jsonwebtoken");

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV !== "production") return "virtual-assistant-local-secret";
  throw new Error("JWT_SECRET is missing");
};

const gentoken = (userId) => {
  try {
    return jwt.sign(
      { userId },
      getJwtSecret(),
      { expiresIn: "24h" }
    );
  } catch (error) {
    console.error(error.message);
    return null;
  }
};

module.exports = gentoken;

