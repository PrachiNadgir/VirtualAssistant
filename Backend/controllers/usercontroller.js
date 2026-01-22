const userModel = require("../models/userModel");
const { uploadOnCloudinary } = require("../config/cloudinary");
const { geminiResponse } = require("../gemini");
const moment = require("moment-timezone");
const { response } = require("express");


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

        if (req.file) {
            assistantImage = await uploadOnCloudinary(req.file.path);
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

   
    switch (type) {
      case "get-date":
        return res.json({
          type,
          userinput: command,
          response: moment().format("YYYY-MM-DD")
        });

      case "get-time":
        const tz = req.body.timezone || "Asia/Kolkata";
        return res.json({
          type,
          userinput: command,
          response: moment().tz(tz).format("hh:mm A")
        });

      case "get-day": {
  const tz = req.body.timezone || "Asia/Kolkata";

  const today = moment().tz(tz);
  const tomorrow = moment().tz(tz).add(1, "day");

  return res.json({
    type,
    userinput: command,
    response: `Tomorrow is ${tomorrow.format("dddd")}`
  });
}


      case "get-month":
        return res.json({
          type,
          userinput: command,
          response: moment().format("MMMM")
        });

      case "general":
      case "google-search":
      case "youtube-search":
      case "youtube-play":
      case "calculator-open":
      case "instagram-open":
      case "facebook-open":
      case "weather-show":
        return res.json({
          type,
          userinput: gemResult.userinput || command,
          response: gemResult.response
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
