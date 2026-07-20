const userModel = require("../models/userModel");
const { uploadOnCloudinary } = require("../config/cloudinary");
const { geminiResponse } = require("../gemini");
const axios = require("axios");
const moment = require("moment-timezone");
const mongoose = require("mongoose");
const localAuthStore = require("../config/localAuthStore");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const useDatabase = () => mongoose.connection.readyState === 1;
const isLocalUserId = (id) => typeof id === "string" && id.startsWith("local_");

const findUserById = async (id, selectPassword = true) => {
  logger.info("User DB lookup started", { userId: id, useDatabase: useDatabase(), selectPassword });

  if (isLocalUserId(id) || !useDatabase()) {
    const localUser = await localAuthStore.findUserById(id);
    logger.info("User DB lookup completed", { userId: id, found: Boolean(localUser), source: "local-store" });
    return localUser;
  }

  const query = userModel.findById(id);
  const user = selectPassword ? await query : await query.select("-password");
  logger.info("User DB lookup completed", { userId: id, found: Boolean(user), source: "mongodb" });
  return user;
};

const updateUserById = async (id, patch) => {
  logger.info("User DB update started", { userId: id, patch });

  if (isLocalUserId(id) || !useDatabase()) {
    const user = await localAuthStore.updateUserById(id, patch);
    logger.info("User DB update completed", { userId: id, updated: Boolean(user), source: "local-store" });
    return user;
  }

  const user = await userModel.findByIdAndUpdate(id, patch, { new: true }).select("-password");
  logger.info("User DB update completed", { userId: id, updated: Boolean(user), source: "mongodb" });
  return user;
};

const createOpenUrlResult = (targetUrl, response, userinput = "") => ({
  type: "open-url",
  targetUrl,
  userinput,
  response,
});

const getYouTubeVideoUrl = async (q) => {
  const key = process.env.YOUTUBE_API_KEY;
  logger.info("YouTube lookup started", { query: q, hasApiKey: Boolean(key) });

  if (!key) {
    logger.warn("YouTube lookup skipped", { reason: "YOUTUBE_API_KEY missing" });
    return null;
  }

  try {
    const resp = await axios.get("https://www.googleapis.com/youtube/v3/search", {
      params: {
        part: "snippet",
        q,
        type: "video",
        maxResults: 1,
        key,
      },
      timeout: 10000,
      proxy: false,
    });

    const item = resp.data.items && resp.data.items[0];
    const url = item ? `https://www.youtube.com/watch?v=${item.id.videoId}` : null;
    logger.info("YouTube lookup completed", { query: q, found: Boolean(url), status: resp.status });
    return url;
  } catch (error) {
    logger.warn("YouTube lookup failed", { query: q, error: logger.serializeError(error) });
    return null;
  }
};

const parseUtilityCommand = (command, timezone = "Asia/Kolkata") => {
  logger.info("Utility command parse started", { command, timezone });
  const normalized = command.toLowerCase().trim();
  const now = moment().tz(timezone);

  if (/^(what time is it|what's the time|whats the time|current time|tell me the time|show me the time|time please)$/.test(normalized)) {
    return { type: "general", userinput: command, response: `The time is ${now.format("hh:mm A")}.` };
  }

  if (/^(what is the date|what's the date|whats the date|today's date|todays date|show me the date|tell me the date|date please)$/.test(normalized)) {
    return { type: "general", userinput: command, response: `Today is ${now.format("dddd, MMMM D, YYYY")}.` };
  }

  if (/\b(day)\b/.test(normalized) && /\b(today|tomorrow|yesterday|what)\b/.test(normalized)) {
    const targetDay = /\btomorrow\b/.test(normalized)
      ? now.clone().add(1, "day")
      : /\byesterday\b/.test(normalized)
        ? now.clone().subtract(1, "day")
        : now;
    return { type: "general", userinput: command, response: `It is ${targetDay.format("dddd")}.` };
  }

  if (/\b(month)\b/.test(normalized) && /\b(current|this|what)\b/.test(normalized)) {
    return { type: "general", userinput: command, response: `The month is ${now.format("MMMM")}.` };
  }

  logger.info("Utility command parse completed", { matched: false });
  return null;
};

const parseLocalCommand = async (command) => {
  logger.info("Local command parse started", { command });
  const normalized = command.toLowerCase().trim();
  const cleaned = normalized.replace(/^(please\s+)?(open|launch|start|go to|turn on)\s+(the\s+)?/, "").trim();

  const sites = [
    { pattern: /^(github|git hub)\b/, url: "https://github.com", response: "Opening GitHub." },
    { pattern: /^linkedin\b/, url: "https://www.linkedin.com", response: "Opening LinkedIn." },
    { pattern: /^youtube\b/, url: "https://www.youtube.com", response: "Opening YouTube." },
    { pattern: /^google\b/, url: "https://www.google.com", response: "Opening Google." },
    { pattern: /^instagram\b/, url: "https://www.instagram.com", response: "Opening Instagram." },
    { pattern: /^facebook\b/, url: "https://www.facebook.com", response: "Opening Facebook." },
    { pattern: /^calculator\b/, url: "https://www.online-calculator.com/", response: "Opening Calculator." },
  ];

  for (const site of sites) {
    if (site.pattern.test(cleaned) || site.pattern.test(normalized)) {
      logger.info("Local command parse completed", { matched: true, type: "site", targetUrl: site.url });
      return createOpenUrlResult(site.url, site.response, cleaned || normalized);
    }
  }

  const playMatch = normalized.match(/^play(?:\s+(.+?))?(?:\s+(on|in)\s+youtube)?$/);
  if (playMatch) {
    const rawQuery = (playMatch[1] || "").replace(/\bsong\b/g, "").trim();
    const query = rawQuery || "popular music";
    const videoUrl = await getYouTubeVideoUrl(query);
    const fallbackUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    logger.info("Local command parse completed", { matched: true, type: "youtube-play", usedFallback: !videoUrl });
    return createOpenUrlResult(videoUrl || fallbackUrl, `Playing ${query} on YouTube.`, query);
  }

  const youtubeSearchMatch = normalized.match(/^(search|find)\s+(.+?)(\s+(on|in)\s+youtube)$/);
  if (youtubeSearchMatch) {
    const query = youtubeSearchMatch[2].trim();
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    logger.info("Local command parse completed", { matched: true, type: "youtube-search", query });
    return createOpenUrlResult(url, `Searching YouTube for ${query}.`, query);
  }

  const googleMatch = normalized.match(/^(google|search google for|search on google for)\s+(.+)$/);
  if (googleMatch) {
    const query = googleMatch[2].trim();
    logger.info("Local command parse completed", { matched: true, type: "google-search", query });
    return createOpenUrlResult(`https://www.google.com/search?q=${encodeURIComponent(query)}`, `Searching Google for ${query}.`, query);
  }

  logger.info("Local command parse completed", { matched: false });
  return null;
};


const isStartInterviewCommand = (command) => /^(take my interview|start interview|begin interview|interview me|mock interview|conduct interview|start technical interview)$/i.test(command.trim());
const isEndInterviewCommand = (command) => /^(end interview|stop interview|finish interview|exit interview mode)$/i.test(command.trim());

const persistInterviewState = async (userId, user, patch) => {
  Object.assign(user, patch);
  if (typeof user.save === "function") {
    await user.save();
    return user;
  }
  return localAuthStore.updateUserById(userId, patch);
};


const createInitialInterviewState = () => ({
  currentStage: "INTRODUCTION",
  currentQuestionNumber: 1,
  currentRole: "",
  currentDifficulty: "Medium",
  totalScore: 0,
  previousQuestions: [],
  currentQuestion: "May I know your name?",
  lastCandidateAnswer: "",
});

const getInterviewState = (user) => user.interviewState || createInitialInterviewState();

const extractScoreFromResponse = (response) => {
  const match = String(response || "").match(/Score\s*\n\s*(\d+(?:\.\d+)?)\s*\/\s*10/i) || String(response || "").match(/(\d+(?:\.\d+)?)\s*\/\s*10/);
  return match ? Number(match[1]) : null;
};

const inferInterviewState = (state, command, interviewerResponse = "") => {
  const nextState = { ...state };
  nextState.lastCandidateAnswer = command;
  if (interviewerResponse) {
    const score = extractScoreFromResponse(interviewerResponse);
    if (score !== null) {
      nextState.answeredCount = Number(nextState.answeredCount || 0) + 1;
      nextState.totalScore = Math.round((((Number(nextState.totalScore || 0) * (nextState.answeredCount - 1)) + (score * 10)) / nextState.answeredCount));
    }
    nextState.currentQuestion = interviewerResponse.split("Next Question").pop().trim() || interviewerResponse;
    nextState.previousQuestions = [...(nextState.previousQuestions || []), nextState.currentQuestion].slice(-60);
  }

  const normalized = command.toLowerCase();
  if (nextState.currentStage === "INTRODUCTION") {
    if (!nextState.candidateName && nextState.currentQuestionNumber === 1) {
      nextState.candidateName = command.trim();
      nextState.currentQuestionNumber = 2;
    } else if (!nextState.experienceType && /fresher|experienced/.test(normalized)) {
      nextState.experienceType = normalized.includes("experienced") ? "Experienced" : "Fresher";
      nextState.currentQuestionNumber = 3;
    } else if (!nextState.currentRole && nextState.currentQuestionNumber >= 3) {
      nextState.currentRole = command.trim();
      nextState.currentQuestionNumber = 4;
    } else if (/easy|medium|hard/.test(normalized)) {
      nextState.currentDifficulty = normalized.includes("hard") ? "Hard" : normalized.includes("easy") ? "Easy" : "Medium";
      nextState.currentQuestionNumber = 5;
    } else if (nextState.currentQuestionNumber >= 5) {
      nextState.currentStage = "TECHNICAL";
      nextState.currentQuestionNumber = 1;
    }
  } else if (nextState.currentStage !== "FINAL_REPORT") {
    nextState.currentQuestionNumber = Number(nextState.currentQuestionNumber || 0) + 1;
    if (nextState.currentStage === "TECHNICAL" && nextState.currentQuestionNumber > 15) {
      nextState.currentStage = "CODING";
      nextState.currentQuestionNumber = 1;
    } else if (nextState.currentStage === "CODING" && nextState.currentQuestionNumber > 2) {
      nextState.currentStage = "APTITUDE";
      nextState.currentQuestionNumber = 1;
    } else if (nextState.currentStage === "APTITUDE" && nextState.currentQuestionNumber > 30) {
      nextState.currentStage = "HR";
      nextState.currentQuestionNumber = 1;
    } else if (nextState.currentStage === "HR" && nextState.currentQuestionNumber > 10) {
      nextState.currentStage = "FINAL_REPORT";
    }
  }

  return nextState;
};
const addInterviewTranscript = (user, role, content) => {
  if (!Array.isArray(user.interviewTranscript)) user.interviewTranscript = [];
  user.interviewTranscript.push({ role, content, date: new Date() });
  user.interviewTranscript = user.interviewTranscript.slice(-40);
};
const sanitizeUser = (user) => {
  if (!user) return null;
  const plainUser = typeof user.toObject === "function" ? user.toObject() : { ...user };
  delete plainUser.password;
  return plainUser;
};

const getCurrentUser = async (req, res) => {
  logger.info("Current user controller started", { userId: req.userId });
  const user = await findUserById(req.userId, false);

  if (!user) {
    throw new ApiError(404, "User not found", `No user found for id ${req.userId}`);
  }

  logger.info("Current user response sent", { userId: req.userId });
  return res.status(200).json(sanitizeUser(user));
};

const updateAssistantImage = async (req, res) => {
  logger.info("Update assistant controller started", { userId: req.userId, body: req.body, hasFile: Boolean(req.file) });
  const assistantName = typeof req.body?.assistantName === "string" ? req.body.assistantName.trim() : "";
  let assistantImage = typeof req.body?.imageURL === "string" ? req.body.imageURL.trim() : "";

  if (!assistantName) {
    throw new ApiError(400, "Assistant name is required", "assistantName must be provided");
  }

  if (req.file) {
    logger.info("Cloudinary upload started", { userId: req.userId, filename: req.file.filename });
    assistantImage = await uploadOnCloudinary(req.file.path);
    logger.info("Cloudinary upload completed", { userId: req.userId, hasAssistantImage: Boolean(assistantImage) });
  }

  if (!assistantImage) {
    throw new ApiError(400, "Assistant image is required", "Send imageURL or assistantImage file");
  }

  const user = await updateUserById(req.userId, {
    assistantName,
    assistantImage,
    assistantConfigured: true,
  });

  if (!user) {
    throw new ApiError(404, "User not found", `No user found for id ${req.userId}`);
  }

  logger.info("Update assistant response sent", { userId: req.userId });
  return res.status(200).json(sanitizeUser(user));
};

const askToAssistant = async (req, res) => {
  logger.info("Ask assistant controller started", { userId: req.userId, body: req.body });

  const command = typeof req.body?.command === "string" ? req.body.command.trim() : "";
  const timezone = typeof req.body?.timezone === "string" && req.body.timezone.trim()
    ? req.body.timezone.trim()
    : "Asia/Kolkata";

  logger.info("Ask assistant validation started", { userId: req.userId, hasCommand: Boolean(command), timezone });
  if (!command) {
    throw new ApiError(400, "Command required", "Request body must include a non-empty command string");
  }

  if (!req.userId) {
    throw new ApiError(401, "Unauthorized", "Authenticated user id was not found on request");
  }

  const user = await findUserById(req.userId);
  if (!user) {
    throw new ApiError(401, "User not found", `No authenticated user found for id ${req.userId}`);
  }

  logger.info("History update started", { userId: req.userId, command });
  if (!Array.isArray(user.history)) user.history = [];
  user.history.push({ command, date: new Date() });

  if (typeof user.save === "function") {
    await user.save();
  } else {
    await localAuthStore.updateUserById(req.userId, { history: user.history });
  }
  logger.info("History update completed", { userId: req.userId, historyLength: user.history.length });

  if (isStartInterviewCommand(command)) {
    await persistInterviewState(req.userId, user, {
      interviewMode: true,
      interviewTranscript: [{ role: "candidate", content: command, date: new Date() }],
      interviewState: createInitialInterviewState(),
    });
    return res.status(200).json({
      success: true,
      type: "general",
      userinput: command,
      interviewMode: true,
      response: "Hello! Welcome to your IT Technical Interview. May I know your name?",
    });
  }

  if (isEndInterviewCommand(command)) {
    addInterviewTranscript(user, "candidate", command);
    const finalReport = await geminiResponse(command, user.assistantName || "GOJO", user.name || "User", timezone, {
      interviewMode: true,
      interviewTranscript: user.interviewTranscript,
      interviewState: { ...getInterviewState(user), currentStage: "FINAL_REPORT", lastCandidateAnswer: command },
    });
    if (finalReport?.response) {
      addInterviewTranscript(user, "interviewer", finalReport.response);
    }
    await persistInterviewState(req.userId, user, {
      interviewMode: false,
      interviewTranscript: user.interviewTranscript,
      interviewState: { ...getInterviewState(user), currentStage: "FINAL_REPORT", lastCandidateAnswer: command },
    });
    return res.status(200).json({
      success: true,
      type: "general",
      userinput: command,
      interviewMode: false,
      response: finalReport?.response || "Interview ended. I am back to normal assistant mode.",
    });
  }

  if (user.interviewMode) {
    addInterviewTranscript(user, "candidate", command);
    const interviewResult = await geminiResponse(command, user.assistantName || "GOJO", user.name || "User", timezone, {
      interviewMode: true,
      interviewTranscript: user.interviewTranscript,
      interviewState: getInterviewState(user),
    });

    if (!interviewResult) {
      return res.status(503).json({ success: false, message: "AI interview service temporarily unavailable" });
    }

    addInterviewTranscript(user, "interviewer", interviewResult.response || "");
    const nextInterviewState = inferInterviewState(getInterviewState(user), command, interviewResult.response || "");
    await persistInterviewState(req.userId, user, {
      interviewTranscript: user.interviewTranscript,
      interviewState: nextInterviewState,
    });

    return res.status(200).json({
      success: true,
      type: "general",
      userinput: command,
      response: interviewResult.response || "Please continue with your answer.",
      interviewMode: true,
    });
  }

  const utilityResult = parseUtilityCommand(command, timezone);
  if (utilityResult) {
    logger.info("Ask assistant response sent", { userId: req.userId, source: "utility", type: utilityResult.type });
    return res.status(200).json({ success: true, ...utilityResult });
  }

  const localResult = await parseLocalCommand(command);
  if (localResult) {
    logger.info("Ask assistant response sent", { userId: req.userId, source: "local-command", type: localResult.type });
    return res.status(200).json({ success: true, ...localResult });
  }

  logger.info("AI provider request started", { userId: req.userId, providerPreference: process.env.GEMINI_API_KEY ? "gemini" : "azure-openai" });
  const gemResult = await geminiResponse(command, user.assistantName || "GOJO", user.name || "User", timezone);
  logger.info("AI provider request completed", { userId: req.userId, success: Boolean(gemResult), type: gemResult?.type });

  if (!gemResult) {
    logger.warn("AI service unavailable", { userId: req.userId, command });
    return res.status(503).json({
      success: false,
      message: "AI service temporarily unavailable",
      error: "AI provider failed or is not configured",
      timestamp: new Date().toISOString(),
    });
  }

  if (gemResult.type === "open-url" && gemResult.targetUrl) {
    const payload = {
      success: true,
      type: "open-url",
      targetUrl: gemResult.targetUrl,
      userinput: gemResult.userinput || command,
      response: gemResult.response || "Opening that now.",
    };
    logger.info("Ask assistant response sent", { userId: req.userId, source: "ai", type: payload.type });
    return res.status(200).json(payload);
  }

  const payload = {
    success: true,
    type: "general",
    userinput: gemResult.userinput || command,
    response: gemResult.response || "I did not understand the command.",
    sources: gemResult.sources || [],
  };
  logger.info("Ask assistant response sent", { userId: req.userId, source: "ai", type: payload.type });
  return res.status(200).json(payload);
};

module.exports = {
  getCurrentUser,
  updateAssistantImage,
  askToAssistant,
};







