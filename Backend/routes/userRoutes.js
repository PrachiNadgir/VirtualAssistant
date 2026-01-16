const express = require("express");
const {
    getCurrentUser,
    updateAssistantImage,
    askToAssistant
} = require("../controllers/usercontroller");

const isAuth = require("../middlewares/isAuth");
const upload = require("../middlewares/multer");

const authUserrouter = express.Router();

authUserrouter.get("/current", isAuth, getCurrentUser);

authUserrouter.post(
    "/update-assistant-image",
    isAuth,
    upload.single("assistantImage"),
    updateAssistantImage
);
authUserrouter.post("/asktoassistant", isAuth,askToAssistant);

module.exports = authUserrouter;
