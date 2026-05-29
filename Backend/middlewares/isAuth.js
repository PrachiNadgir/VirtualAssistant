const jwt = require("jsonwebtoken");

const isAuth = (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      // development bypass: allow DEV_FORCE_USER_ID to be treated as authenticated
      if (process.env.DEV_FORCE_USER_ID) {
        req.userId = process.env.DEV_FORCE_USER_ID;
        return next();
      }
      return res.status(401).json({ message: "Unauthorized" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;

    next();
  } catch (error) {
    if (process.env.DEV_FORCE_USER_ID) {
      req.userId = process.env.DEV_FORCE_USER_ID;
      return next();
    }
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

module.exports = isAuth;
