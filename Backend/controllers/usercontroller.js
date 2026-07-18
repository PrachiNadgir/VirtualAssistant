const userModel = require("../models/userModel");
const { uploadOnCloudinary } = require("../config/cloudinary");
const { geminiResponse } = require("../gemini");
const axios = require("axios");
const moment = require("moment-timezone");
const mongoose = require("mongoose");
const localAuthStore = require("../config/localAuthStore");

const useDatabase = () => mongoose.connection.readyState === 1;

const createOpenUrlResult = (targetUrl, response, userinput = "") => ({
  type: "open-url",
  targetUrl,
  userinput,
  response,
});

const getYouTubeVideoUrl = async (q) => {
  try {
    const key = process.env.YOUTUBE_API_KEY;
    if (!key) return null;

    const resp = await axios.get("https://www.googleapis.com/youtube/v3/search", {
      params: {
        part: "snippet",
        q,
        type: "video",
        maxResults: 1,
        key,
      },
    });

    const item = resp.data.items && resp.data.items[0];
    if (!item) return null;
    return `https://www.youtube.com/watch?v=${item.id.videoId}`;
  } catch (err) {
    console.warn("YouTube lookup failed:", err?.message || err);
    return null;
  }
};

const parseUtilityCommand = (command, timezone = "Asia/Kolkata") => {
  const normalized = command.toLowerCase().trim();
  const now = moment().tz(timezone);

  if (/^(what time is it|what's the time|whats the time|current time|tell me the time|show me the time|time please)$/.test(normalized)) {
    return {
      type: "general",
      userinput: command,
      response: `The time is ${now.format("hh:mm A")}.`,
    };
  }

  if (/^(what is the date|what's the date|whats the date|today's date|todays date|show me the date|tell me the date|date please)$/.test(normalized)) {
    return {
      type: "general",
      userinput: command,
      response: `Today is ${now.format("dddd, MMMM D, YYYY")}.`,
    };
  }

  if (/\b(day)\b/.test(normalized) && /\b(today|tomorrow|yesterday|what)\b/.test(normalized)) {
    const targetDay = /\btomorrow\b/.test(normalized)
      ? now.clone().add(1, "day")
      : /\byesterday\b/.test(normalized)
        ? now.clone().subtract(1, "day")
        : now;

    return {
      type: "general",
      userinput: command,
      response: `It is ${targetDay.format("dddd")}.`,
    };
  }

  if (/\b(month)\b/.test(normalized) && /\b(current|this|what)\b/.test(normalized)) {
    return {
      type: "general",
      userinput: command,
      response: `The month is ${now.format("MMMM")}.`,
    };
  }

  return null;
};

const parseLocalCommand = async (command) => {
  const normalized = command.toLowerCase().trim();
  const cleaned = normalized.replace(/^(please\s+)?(open|launch|start|go to)\s+(the\s+)?/, "").trim();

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
      return createOpenUrlResult(site.url, site.response, cleaned || normalized);
    }
  }

  const playMatch = normalized.match(/^play(?:\s+(.+?))?(?:\s+(on|in)\s+youtube)?$/);
  if (playMatch) {
    const rawQuery = (playMatch[1] || "").replace(/\bsong\b/g, "").trim();
    const query = rawQuery || "popular music";
    const videoUrl = await getYouTubeVideoUrl(query);
    const fallbackUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    return createOpenUrlResult(videoUrl || fallbackUrl, `Playing ${query} on YouTube.`, query);
  }

  const youtubeSearchMatch = normalized.match(/^(search|find)\s+(.+?)(\s+(on|in)\s+youtube)$/);
  if (youtubeSearchMatch) {
    const query = youtubeSearchMatch[2].trim();
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    return createOpenUrlResult(url, `Searching YouTube for ${query}.`, query);
  }

  const googleMatch = normalized.match(/^(google|search google for|search on google for)\s+(.+)$/);
  if (googleMatch) {
    const query = googleMatch[2].trim();
    return createOpenUrlResult(
      `https://www.google.com/search?q=${encodeURIComponent(query)}`,
      `Searching Google for ${query}.`,
      query
    );
  }

  return null;
};

const sanitizeUser = (user) => {
  if (!user) return null;
  const plainUser = typeof user.toObject === "function" ? user.toObject() : { ...user };
  delete plainUser.password;
  return plainUser;
};

const getCurrentUser = async (req, res) => {
  try {
    const user = useDatabase()
      ? await userModel.findById(req.userId).select("-password")
      : await localAuthStore.findUserById(req.userId);

    if (!user) {
      return res.status(400).json({ message: "user not found" });
    }

    return res.status(200).json(sanitizeUser(user));
  } catch (error) {
    return res.status(400).json({ message: "get current user error" });
  }
};

const updateAssistantImage = async (req, res) => {
  try {
    const { assistantName, imageURL } = req.body;
    let assistantImage = imageURL;

    if (!assistantName || !assistantName.trim()) {
      return res.status(400).json({ message: "Assistant name is required" });
    }

    if (req.file) {
      assistantImage = await uploadOnCloudinary(req.file.path);
    }

    if (!assistantImage) {
      return res.status(400).json({ message: "Assistant image is required" });
    }

    const patch = {
      assistantName,
      assistantImage,
      assistantConfigured: true
    };

    const user = useDatabase()
      ? await userModel.findByIdAndUpdate(req.userId, patch, { new: true }).select("-password")
      : await localAuthStore.updateUserById(req.userId, patch);

    if (!user) {
      return res.status(404).json({ message: "user not found" });
    }

    return res.status(200).json(sanitizeUser(user));
  } catch (error) {
    console.log(error);
    return res.status(400).json({
      message: "update assistant image error"
    });
  }
};

const askToAssistant = async (req, res) => {
  try {
    const { command, timezone = "Asia/Kolkata" } = req.body;

    if (!command || !command.trim()) {
      return res.status(400).json({ message: "Command required" });
    }

    if (!req.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = useDatabase()
      ? await userModel.findById(req.userId)
      : await localAuthStore.findUserById(req.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    if (!Array.isArray(user.history)) {
      user.history = [];
    }

    user.history.push({ command, date: new Date() });
    if (useDatabase()) {
      await user.save();
    } else {
      await localAuthStore.updateUserById(req.userId, { history: user.history });
    }

    const utilityResult = parseUtilityCommand(command, timezone);
    if (utilityResult) {
      return res.json(utilityResult);
    }

    const localResult = await parseLocalCommand(command);
    if (localResult) {
      return res.json(localResult);
    }

    const gemResult = await geminiResponse(
      command,
      user.assistantName,
      user.name,
      timezone
    );

    if (!gemResult) {
      return res.json({
        type: "general",
        userinput: command,
        response: "Sorry, I am having trouble connecting right now. Please check the AI API key and try again."
      });
    }

    if (gemResult.type === "open-url" && gemResult.targetUrl) {
      return res.json({
        type: "open-url",
        targetUrl: gemResult.targetUrl,
        userinput: gemResult.userinput || command,
        response: gemResult.response || "Opening that now.",
      });
    }

    return res.json({
      type: "general",
      userinput: gemResult.userinput || command,
      response: gemResult.response || "I did not understand the command.",
      sources: gemResult.sources || [],
    });
  } catch (error) {
    console.error("askToAssistant error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getCurrentUser,
  updateAssistantImage,
  askToAssistant
};

