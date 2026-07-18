const jwt = require("jsonwebtoken");

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV !== "production") return "virtual-assistant-local-secret";
  throw new Error("JWT_SECRET is missing");
};

const isAuth = (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    req.userId = decoded.userId;

    next();
  } catch (error) { 
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

module.exports = isAuth;

