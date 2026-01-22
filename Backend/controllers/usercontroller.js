const userModel = require("../models/userModel");
const { uploadOnCloudinary } = require("../config/cloudinary");
const { geminiResponse } = require("../gemini");
const moment = require("moment");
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


const userModel = require("../models/userModel");
const { uploadOnCloudinary } = require("../config/cloudinary");
const { geminiResponse } = require("../gemini");
const moment = require("moment");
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
        const user = await userModel.findById(req.userId);
        user.history.push({ command, date: new Date() });
        await user.save();
        const userName = user.name;
        const assistantName = user.assistantName;
        const result = await geminiResponse(command, assistantName, userName);
        


        if (!result) {
            return res.json({
                type: "general",
                userinput: command,
                response: "Sorry, I am having trouble connecting right now."
            });
        }


        let gemResult;

try {
  const jsonMatch = result.match(/{[\s\S]*}/);
  if (jsonMatch) {
    gemResult = JSON.parse(jsonMatch[0]);
  } else {
    gemResult = {
      type: "general",
      userinput: command,
      response: result
    };
  }
} catch (err) {
  console.error("JSON parse error:", err);
  gemResult = {
    type: "general",
    userinput: command,
    response: result
  };
}

const type = gemResult.type;

        switch (type) {
            case "get-date":
                return res.json({
                    type, userinput: gemResult.userinput, response: `Current date is ${moment().format("YYYY-MM-DD")}`
                });
            case "get-time":
                return res.json({
                    type, userinput: gemResult.userinput, response: `Current time is ${moment().format("HH:mm:A")}`
                })
            case "get-day":
                return res.json({
                    type, userinput: gemResult.userinput, response: `Today is ${moment().format("dddd")}`
                })
            case "get-month":
                return res.json({
                    type, userinput: gemResult.userinput, response: `Current month is ${moment().format("MMMM")}`
                })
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
                    userinput: gemResult.userinput,
                    response: gemResult.response
                });
            default:
                return res.status(400).json({ response: "I did not understand the command" });
        }


    } catch (error) {
        console.log(error);
        return res.status(400).json({ message: "ask assistant error" });
    }
};

module.exports = {
    getCurrentUser,
    updateAssistantImage,
    askToAssistant
};


module.exports = {
    getCurrentUser,
    updateAssistantImage,
    askToAssistant
};
