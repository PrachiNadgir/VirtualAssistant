const userModel = require("../models/userModel");
const { uploadOnCloudinary } = require("../config/cloudinary");
const { geminiResponse } = require("../gemini");
const axios = require("axios");
const moment = require("moment-timezone");


const getCurrentUser = async (req, res) => {
    try {
        const user = await userModel
            .findById(req.userId)
            .select("-password");

        if (!user) {
            return res.status(400).json({ message: "user not found" });
        }

        return res.status(200).json(user);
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

        const user = await userModel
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
    const { command } = req.body;

   
    if (!command || !command.trim()) {
      return res.status(400).json({ message: "Command required" });
    }

    
    if (!req.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await userModel.findById(req.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }


    if (!Array.isArray(user.history)) {
      user.history = [];
    }

   
    user.history.push({ command, date: new Date() });
    await user.save();

    const normalizedCommand = command.toLowerCase().trim();
    if (/^(open|launch|start)\s+(the\s+)?youtube\b/.test(normalizedCommand)) {
      return res.json({
        type: "youtube-open",
        userinput: "youtube",
        response: "Opening YouTube."
      });
    }

   
    const gemResult = await geminiResponse(
      command,
      user.assistantName,
      user.name
    );

   
    if (!gemResult) {
      return res.json({
        type: "general",
        userinput: command,
        response: "Sorry, I am having trouble connecting right now."
      });
    }

    const type = gemResult.type;

    // helper: fetch first YouTube video URL for a query when API key is provided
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

    switch (type) {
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

      case "youtube-play": {
        const userinput = gemResult.userinput || command;
        const playUrl = await getYouTubeVideoUrl(userinput);
        return res.json({
          type,
          userinput,
          response: gemResult.response,
          playUrl,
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
