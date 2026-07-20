const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const logger = require("./utils/logger");
const ApiError = require("./utils/ApiError");
const requestLogger = require("./middlewares/requestLogger");
const errorHandler = require("./middlewares/errorHandler");

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes");
const jarvisRoutes = require("./routes/jarvisRoutes");
const interviewRoutes = require("./routes/interviewRoutes");

// Initialize MongoDB connection (robust, retries, and diagnostics inside)
connectDB()
  .then((ok) => {
    if (!ok && process.env.NODE_ENV === "production") {
      logger.error("MongoDB is required in production. Exiting.");
      process.exit(1);
    }
  })
  .catch((err) => {
    logger.error("connectDB threw an unexpected error", { error: logger.serializeError(err) });
    if (process.env.NODE_ENV === "production") process.exit(1);
  });

logger.info("Environment loaded", {
  port,
  nodeEnv: process.env.NODE_ENV || "development",
  hasMongoUri: Boolean(process.env.MONGODB_URI || process.env.MONGO_URI),
  hasJwtSecret: Boolean(process.env.JWT_SECRET),
  hasGeminiApiKey: Boolean(process.env.GEMINI_API_KEY),
  hasAzureOpenAIEndpoint: Boolean(process.env.AZURE_OPENAI_ENDPOINT),
  hasAzureOpenAIKey: Boolean(process.env.AZURE_OPENAI_API_KEY),
  hasAzureOpenAIDeployment: Boolean(process.env.AZURE_OPENAI_DEPLOYMENT),
});

const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:43180",
  "http://localhost:43180",
  "https://virtualassistant-3674.onrender.com",
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      const isLocalDevOrigin = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin || "");

      if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin) {
        return callback(null, true);
      }

      logger.warn("CORS blocked origin", { origin });
      return callback(new ApiError(403, "CORS origin not allowed", `Origin ${origin} is not allowed`));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());
app.use(requestLogger);

app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "HI", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/jarvis", jarvisRoutes);
app.use("/api/interview", interviewRoutes);

app.use((req, res, next) => {
  next(new ApiError(404, "Route not found", `${req.method} ${req.originalUrl} is not registered`));
});

app.use(errorHandler);

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection", { error: logger.serializeError(reason) });
});

process.on("uncaughtException", (error) => {
  logger.error("Uncaught exception", { error: logger.serializeError(error) });
});

app.listen(port, () => {
  logger.info("Server started", { port });
});

