const userModel = require("../models/userModel");
const { uploadOnCloudinary } = require("../config/cloudinary");
const { geminiResponse } = require("../gemini");
const axios = require("axios");
const moment = require("moment-timezone");
const mongoose = require("mongoose");
const localAuthStore = require("../config/localAuthStore");
const path = require("path");


const getCurrentUser = async (req, res) => {
    try {
    const useDatabase = mongoose.connection.readyState === 1;
    const user = useDatabase
      ? await userModel.findById(req.userId).select("-password")
      : await localAuthStore.findUserById(req.userId);

        if (!user) {
            return res.status(400).json({ message: "user not found" });
        }

    if (!useDatabase) {
      const { password, ...safeUser } = user;
      return res.status(200).json(safeUser);
    }

        return res.status(200).json(user);
    } catch (error) {
        return res.status(400).json({ message: "get current user error" });
    }
};


const updateAssistantImage = async (req, res) => {
    try {
    const useDatabase = mongoose.connection.readyState === 1;
        const { assistantName, imageURL } = req.body;
        let assistantImage = imageURL;

        if (!assistantName || !assistantName.trim()) {
            return res.status(400).json({ message: "Assistant name is required" });
        }

        if (req.file) {
          const hasCloudinaryConfig = [
            process.env.CLOUDINARY_CLOUD_NAME,
            process.env.CLOUDINARY_API_KEY,
            process.env.CLOUDINARY_API_SECRET,
          ].every(Boolean);

          if (hasCloudinaryConfig) {
            try {
              assistantImage = await uploadOnCloudinary(req.file.path);
            } catch (uploadError) {
              console.warn("Cloudinary upload failed, using local image path:", uploadError?.message || uploadError);
              assistantImage = `/public/${path.basename(req.file.path)}`;
            }
          } else {
            assistantImage = `/public/${path.basename(req.file.path)}`;
          }
        }

        if (!assistantImage || assistantImage === "input") {
            return res.status(400).json({ message: "Assistant image is required" });
        }

        let user;
        if (useDatabase) {
          user = await userModel
            .findByIdAndUpdate(
              req.userId,
              {
                assistantName,
                assistantImage,
                assistantConfigured: true
              },
              { new: true }
            )
            .select("-password");
        } else {
          user = await localAuthStore.updateUserById(req.userId, {
            assistantName,
            assistantImage,
            assistantConfigured: true,
          });
        }

        if (!user) {
          return res.status(400).json({ message: "user not found" });
        }


        if (!useDatabase) {
          const { password, ...safeUser } = user;
          return res.status(200).json(safeUser);
        }

        return res.status(200).json(user);
    } catch (error) {
        console.log(error);
        return res.status(400).json({
            message: "update assistant image error"
        });
    }
};


const askToAssistant = async (req, res) => {
  try {
    console.log('askToAssistant request received:', { userId: req.userId, body: req.body && Object.keys(req.body).length ? { command: String(req.body.command).slice(0,100) } : {} });

    const useDatabase = mongoose.connection.readyState === 1;
    const { command } = req.body;

   
    if (!command || !command.trim()) {
      return res.status(400).json({ message: "Command required" });
    }

    
    if (!req.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    console.log('resolving user for id:', req.userId);
    const user = useDatabase
      ? await userModel.findById(req.userId)
      : await localAuthStore.findUserById(req.userId);
    console.log('resolved user:', !!user, user && user._id);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }


    if (!Array.isArray(user.history)) {
      user.history = [];
    }

   
    try {
      user.history.push({ command, date: new Date() });
      if (useDatabase) {
        await user.save();
      } else {
        await localAuthStore.updateUserById(req.userId, { history: user.history });
      }
    } catch (err) {
      console.warn('Failed to persist history:', err && err.message ? err.message : err);
      // continue without failing the request
    }

    const normalizedCommand = command.toLowerCase().trim();
    if (/^(open|launch|start)\s+(the\s+)?youtube\b/.test(normalizedCommand)) {
      return res.json({
        type: "youtube-open",
        userinput: "youtube",
        response: "Opening YouTube."
      });
    }

   
    // call external Gemini safely with timeout
    let gemResult = null;
    try {
      const GEMINI_TIMEOUT = parseInt(process.env.GEMINI_TIMEOUT_MS || '8000', 10);
      gemResult = await Promise.race([
        geminiResponse(command, user.assistantName, user.name),
        new Promise((_, reject) => setTimeout(() => reject(new Error('gemini-timeout')), GEMINI_TIMEOUT))
      ]);
    } catch (err) {
      console.warn('geminiResponse error or timeout:', err && err.message ? err.message : err);
      gemResult = null;
    }

    if (!gemResult) {
      return res.json({
        type: "general",
        userinput: command,
        response: "Sorry, I am having trouble connecting to the assistant service right now. Please try again later."
      });
    }

    const type = gemResult.type;

    switch (type) {
      case "open-url": {
        return res.json({
          type,
          userinput: gemResult.userinput || command,
          targetUrl: gemResult.targetUrl || "",
          response: gemResult.response || "Opening the selected destination."
        });
      }

      case "get-date": {
        const tz = req.body.timezone || "Asia/Kolkata";
        return res.json({
          type,
          userinput: command,
          response: moment().tz(tz).format("YYYY-MM-DD")
        });
      }

      case "get-time": {
        const tz = req.body.timezone || "Asia/Kolkata";
        return res.json({
          type,
          userinput: command,
          response: moment().tz(tz).format("hh:mm A")
        });
      }

      case "get-day": {
        const tz = req.body.timezone || "Asia/Kolkata";
        const targetDay = /\btomorrow\b/i.test(command)
          ? moment().tz(tz).add(1, "day")
          : moment().tz(tz);

        return res.json({
          type,
          userinput: command,
          response: targetDay.format("dddd")
        });
      }


      case "get-month": {
        const tz = req.body.timezone || "Asia/Kolkata";
        return res.json({
          type,
          userinput: command,
          response: moment().tz(tz).format("MMMM")
        });
      }

      case "general":
      case "joke":
      case "google-search":
      case "youtube-open":
      case "youtube-search":
      case "calculator-open":
      case "instagram-open":
      case "facebook-open":
      case "weather-show":
        return res.json({
          type,
          userinput: gemResult.userinput || command,
          response: gemResult.response,
        });

      default:
        return res.json({
          type: "general",
          userinput: command,
          response: gemResult.response || "I did not understand the command"
        });
    }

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
