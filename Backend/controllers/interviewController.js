const interviewService = require("../services/interviewService");

const getInterviewConfig = (req, res) => {
  res.status(200).json({ success: true, roles: interviewService.roles, difficulties: interviewService.difficulties, durations: interviewService.durations });
};

const startInterview = async (req, res) => {
  const session = await interviewService.createSession(req.body?.candidate);
  res.status(201).json({ success: true, ...session });
};

const answerInterviewQuestion = async (req, res) => {
  const result = await interviewService.submitAnswer(req.params.sessionId, req.body?.answer);
  res.status(200).json({ success: true, ...result });
};

const generateInterviewReport = async (req, res) => {
  const report = await interviewService.generateReport(req.params.sessionId);
  res.status(200).json({ success: true, report });
};

module.exports = { getInterviewConfig, startInterview, answerInterviewQuestion, generateInterviewReport };
