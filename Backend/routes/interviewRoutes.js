const express = require("express");
const asyncHandler = require("../middlewares/asyncHandler");
const { getInterviewConfig, startInterview, answerInterviewQuestion, generateInterviewReport } = require("../controllers/interviewController");

const router = express.Router();

router.get("/config", asyncHandler(getInterviewConfig));
router.post("/sessions", asyncHandler(startInterview));
router.post("/sessions/:sessionId/answers", asyncHandler(answerInterviewQuestion));
router.get("/sessions/:sessionId/report", asyncHandler(generateInterviewReport));

module.exports = router;
