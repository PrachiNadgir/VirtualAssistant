const express = require("express");
const router = express.Router();
const { runJarvisCommand } = require("../controllers/jarvisController");
const asyncHandler = require("../middlewares/asyncHandler");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

router.post("/", asyncHandler(async (req, res) => {
  logger.info("Jarvis route started", { body: req.body });
  const command = typeof req.body?.command === "string" ? req.body.command.trim() : "";
  const apiKey = process.env.JARVIS_API_KEY;

  if (apiKey) {
    const provided = req.get("x-jarvis-key") || req.get("authorization");
    if (!provided || provided !== apiKey) {
      throw new ApiError(401, "Unauthorized", "Invalid or missing Jarvis API key");
    }
  }

  if (!command) {
    throw new ApiError(400, "Command is required", "Request body must include a non-empty command string");
  }

  logger.info("Jarvis command execution started", { command });
  const output = await runJarvisCommand(command);
  logger.info("Jarvis command execution completed", { hasOutput: Boolean(output) });
  return res.status(200).json({ success: true, output });
}));

module.exports = router;