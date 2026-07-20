const express = require("express");
const {
  getCurrentUser,
  updateAssistantImage,
  askToAssistant,
} = require("../controllers/usercontroller");
const isAuth = require("../middlewares/isAuth");
const upload = require("../middlewares/multer");
const asyncHandler = require("../middlewares/asyncHandler");

const authUserrouter = express.Router();

authUserrouter.get("/current", isAuth, asyncHandler(getCurrentUser));
authUserrouter.post(
  "/update-assistant-image",
  isAuth,
  upload.single("assistantImage"),
  asyncHandler(updateAssistantImage)
);
authUserrouter.post("/asktoassistant", isAuth, asyncHandler(askToAssistant));

module.exports = authUserrouter;