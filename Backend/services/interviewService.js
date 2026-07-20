const axios = require("axios");
const { roles, topicCatalog, roleTopicMap, codingCategories, companyStyles } = require("../data/interviewQuestionBank");

const sessions = new Map();
const difficulties = ["Easy", "Medium", "Hard"];
const durations = ["15 Minutes", "30 Minutes", "45 Minutes", "60 Minutes"];

const randomId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
const clampScore = (value) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
const pickMany = (items, count) => [...items].sort(() => Math.random() - 0.5).slice(0, count);

const parseJson = (text) => {
  if (!text) return null;
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try { return JSON.parse(match[0]); } catch { return null; }
};

const extractAzureText = (data) => {
  if (data?.output_text) return data.output_text;
  return (data?.output || []).flatMap((item) => Array.isArray(item.content) ? item.content : []).map((content) => content.text || "").join("");
};

const buildAzureBaseURL = (endpoint) => {
  const baseEndpoint = endpoint.replace(/\/+$/, "");
  if (baseEndpoint.endsWith("/openai/v1")) return `${baseEndpoint}/`;
  if (baseEndpoint.endsWith("/openai")) return `${baseEndpoint}/v1/`;
  return `${baseEndpoint}/openai/v1/`;
};

const requestJsonFromAI = async (prompt, maxOutputTokens = 2400) => {
  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL || "gemini-1.5-flash";
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 1, topP: 0.96, topK: 40, maxOutputTokens } },
      { headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY }, timeout: Number(process.env.AI_TIMEOUT_MS || 22000), proxy: false }
    );
    const rawText = response.data?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
    return parseJson(rawText);
  }

  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
  if (!endpoint || !apiKey || !deployment) return null;

  const response = await axios.post(
    `${buildAzureBaseURL(endpoint)}responses`,
    { model: deployment, instructions: "Return only valid JSON. Do not include markdown.", input: prompt, temperature: 1, top_p: 0.96, max_output_tokens: maxOutputTokens },
    { headers: { "Content-Type": "application/json", "api-key": apiKey }, timeout: Number(process.env.AI_TIMEOUT_MS || 22000), proxy: false }
  );
  return parseJson(extractAzureText(response.data));
};

const normalizeCandidate = (candidate) => ({
  fullName: String(candidate?.fullName || "").trim(), email: String(candidate?.email || "").trim(), experience: String(candidate?.experience || "").trim(),
  experienceType: candidate?.experienceType === "Experienced" ? "Experienced" : "Fresher", college: String(candidate?.college || "").trim(), currentCompany: String(candidate?.currentCompany || "").trim(),
  desiredRole: roles.includes(candidate?.desiredRole) ? candidate.desiredRole : "Software Engineer", difficulty: difficulties.includes(candidate?.difficulty) ? candidate.difficulty : "Medium", duration: durations.includes(candidate?.duration) ? candidate.duration : "30 Minutes",
});

const fallbackTechnicalQuestion = (session, index) => {
  const topics = session.seedTopics.flatMap((key) => topicCatalog[key] || [key]);
  const topic = topics[index % topics.length] || "software engineering";
  return { id: `tech-${index + 1}`, round: "technical", type: "technical", difficulty: session.currentDifficulty, topic, question: `How would you apply ${topic} in a real ${session.candidate.desiredRole} project, and what tradeoffs would you consider?`, intent: "Evaluate practical depth, reasoning, and tradeoff awareness." };
};

const fallbackCodingQuestion = (session, index) => {
  const category = session.seedCodingCategories[index % session.seedCodingCategories.length];
  return { id: `code-${index + 1}`, round: "coding", type: "coding", difficulty: session.currentDifficulty, category, title: `${category} Optimization Challenge`, problemStatement: `Solve a ${category.toLowerCase()} problem suitable for a ${session.candidate.desiredRole}. Explain your approach before coding.`, constraints: ["1 <= n <= 100000", "Inputs may contain duplicates", "Optimize for production-scale data"], examples: [{ input: "nums = [2, 7, 11, 15], target = 9", output: "[0, 1]" }], sampleInput: "nums = [2, 7, 11, 15], target = 9", sampleOutput: "[0, 1]", hiddenTestCases: ["boundary values", "large input", "duplicate values", "negative values"], starterCode: "function solve(input) {\n  // write your approach here\n}", timeLimit: "2 seconds", memoryLimit: "256 MB" };
};

const fallbackHrQuestion = (session, index) => ({ id: `hr-${index + 1}`, round: "hr", type: "hr", difficulty: session.currentDifficulty, question: [`Tell me about a project that proves you are ready for a ${session.candidate.desiredRole} role.`, "Describe a difficult technical disagreement and how you handled it.", "Why should this company hire you for this role?", "Tell me about a failure and what changed afterward.", "How do you handle pressure during production issues?", "What are your short-term and long-term career goals?", "What strengths would your team notice first?", "Which weakness are you actively improving?", "Why are you interested in this role now?", "What compensation expectations do you have?"][index % 10], intent: "Assess communication, self-awareness, ownership, and culture fit." });

const buildGenerationPrompt = (session) => `You are a senior IT interviewer creating a unique adaptive interview. Return only JSON with technicalQuestions, codingQuestions, and hrQuestions arrays. Candidate: ${JSON.stringify(session.candidate)} Company style: ${session.companyStyle} Seed topics: ${JSON.stringify(session.seedTopics)} Seed coding categories: ${JSON.stringify(session.seedCodingCategories)} Generate 15 unique technical questions, 2 coding questions with constraints/examples/hiddenTestCases/starterCode/timeLimit/memoryLimit, and 10 HR questions. No repeats. Match role, experience, difficulty, and company style. Ask WHY/HOW and real-world scenarios.`;

const nextQuestion = (session) => {
  let question;
  if (session.currentRound === "technical") question = session.questions.technical[session.technicalIndex++];
  if (session.currentRound === "coding") question = session.questions.coding[session.codingIndex++];
  if (session.currentRound === "hr") question = session.questions.hr[session.hrIndex++];
  if (!question && session.currentRound === "technical") { session.currentRound = "coding"; question = session.questions.coding[session.codingIndex++]; }
  if (!question && session.currentRound === "coding") { session.currentRound = "hr"; question = session.questions.hr[session.hrIndex++]; }
  if (!question) return null;
  session.askedQuestions.push(question.question || question.problemStatement || question.title);
  return question;
};

const createSession = async (candidateInput) => {
  const candidate = normalizeCandidate(candidateInput);
  if (!candidate.fullName || !candidate.email) { const error = new Error("Full name and email are required"); error.statusCode = 400; throw error; }
  const seedTopics = pickMany(roleTopicMap[candidate.desiredRole] || Object.keys(topicCatalog), 6);
  const seedCodingCategories = pickMany(codingCategories, 5);
  const session = { id: randomId(), candidate, companyStyle: pickMany(companyStyles, 1)[0], seedTopics, seedCodingCategories, currentDifficulty: candidate.difficulty, currentRound: "technical", technicalIndex: 0, codingIndex: 0, hrIndex: 0, askedQuestions: [], answers: [], scores: [], createdAt: new Date().toISOString() };
  const generated = await requestJsonFromAI(buildGenerationPrompt(session), 7000).catch(() => null);
  session.questions = { technical: Array.isArray(generated?.technicalQuestions) && generated.technicalQuestions.length ? generated.technicalQuestions.slice(0, 20) : Array.from({ length: 15 }, (_, index) => fallbackTechnicalQuestion(session, index)), coding: Array.isArray(generated?.codingQuestions) && generated.codingQuestions.length ? generated.codingQuestions.slice(0, 2) : Array.from({ length: 2 }, (_, index) => fallbackCodingQuestion(session, index)), hr: Array.isArray(generated?.hrQuestions) && generated.hrQuestions.length ? generated.hrQuestions.slice(0, 10) : Array.from({ length: 10 }, (_, index) => fallbackHrQuestion(session, index)) };
  sessions.set(session.id, session);
  return { sessionId: session.id, candidate: session.candidate, companyStyle: session.companyStyle, currentRound: session.currentRound, question: nextQuestion(session) };
};

const buildEvaluationPrompt = (session, question, answer) => `Evaluate this IT interview answer. Return only JSON with score, sectionScores, feedback, strengths, weaknesses, followUpQuestion, difficultyShift. Candidate: ${JSON.stringify(session.candidate)} Current difficulty: ${session.currentDifficulty} Round: ${session.currentRound} Question: ${JSON.stringify(question)} Answer: ${answer}`;

const submitAnswer = async (sessionId, answer) => {
  const session = sessions.get(sessionId);
  if (!session) { const error = new Error("Interview session not found"); error.statusCode = 404; throw error; }
  const text = String(answer || "").trim();
  if (!text) { const error = new Error("Answer is required"); error.statusCode = 400; throw error; }
  const question = { technical: session.questions.technical[session.technicalIndex - 1], coding: session.questions.coding[session.codingIndex - 1], hr: session.questions.hr[session.hrIndex - 1] }[session.currentRound];
  const evaluation = await requestJsonFromAI(buildEvaluationPrompt(session, question, text), 1800).catch(() => null);
  const normalizedEvaluation = { score: clampScore(evaluation?.score || (text.length > 220 ? 74 : text.length > 80 ? 58 : 38)), sectionScores: Object.fromEntries(Object.entries(evaluation?.sectionScores || {}).map(([key, value]) => [key, clampScore(value)])), feedback: evaluation?.feedback || "Answer recorded. Add more specifics, tradeoffs, and examples to improve the score.", strengths: Array.isArray(evaluation?.strengths) ? evaluation.strengths.slice(0, 4) : [], weaknesses: Array.isArray(evaluation?.weaknesses) ? evaluation.weaknesses.slice(0, 4) : [], followUpQuestion: typeof evaluation?.followUpQuestion === "string" ? evaluation.followUpQuestion.trim() : "", difficultyShift: ["increase", "decrease", "same"].includes(evaluation?.difficultyShift) ? evaluation.difficultyShift : "same" };
  if (normalizedEvaluation.difficultyShift === "increase" && session.currentDifficulty !== "Hard") session.currentDifficulty = session.currentDifficulty === "Easy" ? "Medium" : "Hard";
  if (normalizedEvaluation.difficultyShift === "decrease" && session.currentDifficulty !== "Easy") session.currentDifficulty = session.currentDifficulty === "Hard" ? "Medium" : "Easy";
  session.answers.push({ round: session.currentRound, question, answer: text, evaluation: normalizedEvaluation, answeredAt: new Date().toISOString() });
  session.scores.push(normalizedEvaluation.score);
  const shouldAskFollowUp = normalizedEvaluation.followUpQuestion && Math.random() > 0.25;
  const next = shouldAskFollowUp ? { id: `follow-${randomId()}`, round: session.currentRound, type: "follow-up", difficulty: session.currentDifficulty, question: normalizedEvaluation.followUpQuestion } : nextQuestion(session);
  if (shouldAskFollowUp) session.askedQuestions.push(normalizedEvaluation.followUpQuestion);
  return { evaluation: normalizedEvaluation, currentDifficulty: session.currentDifficulty, currentRound: session.currentRound, nextQuestion: next, completed: !next };
};

const buildReportPrompt = (session) => `Create a professional IT interview report. Return only JSON with overallScore, technicalScore, codingScore, hrScore, communicationScore, strengths, weaknesses, knowledgeGaps, recommendedTopics, suggestedLearningResources, idealAnswers, hiringRecommendation, estimatedExperienceLevel, companyReadiness, summary. Candidate: ${JSON.stringify(session.candidate)} Company style: ${session.companyStyle} Transcript and evaluations: ${JSON.stringify(session.answers)}`;

const generateReport = async (sessionId) => {
  const session = sessions.get(sessionId);
  if (!session) { const error = new Error("Interview session not found"); error.statusCode = 404; throw error; }
  const average = session.scores.length ? clampScore(session.scores.reduce((sum, score) => sum + score, 0) / session.scores.length) : 0;
  const report = await requestJsonFromAI(buildReportPrompt(session), 4000).catch(() => null);
  return { overallScore: clampScore(report?.overallScore || average), technicalScore: clampScore(report?.technicalScore || average), codingScore: clampScore(report?.codingScore || average), hrScore: clampScore(report?.hrScore || average), communicationScore: clampScore(report?.communicationScore || average), strengths: Array.isArray(report?.strengths) ? report.strengths : [], weaknesses: Array.isArray(report?.weaknesses) ? report.weaknesses : [], knowledgeGaps: Array.isArray(report?.knowledgeGaps) ? report.knowledgeGaps : [], recommendedTopics: Array.isArray(report?.recommendedTopics) ? report.recommendedTopics : [], suggestedLearningResources: Array.isArray(report?.suggestedLearningResources) ? report.suggestedLearningResources : [], idealAnswers: Array.isArray(report?.idealAnswers) ? report.idealAnswers : [], hiringRecommendation: report?.hiringRecommendation || (average >= 75 ? "Hire" : average >= 60 ? "Leaning Hire" : "No Hire"), estimatedExperienceLevel: report?.estimatedExperienceLevel || session.candidate.experience || "Entry level", companyReadiness: report?.companyReadiness || `${session.companyStyle}-style readiness is ${average >= 70 ? "promising" : "developing"}.`, summary: report?.summary || "Interview completed with adaptive technical, coding, and HR evaluation.", transcript: session.answers, candidate: session.candidate, companyStyle: session.companyStyle, generatedAt: new Date().toISOString() };
};

module.exports = { roles, difficulties, durations, createSession, submitAnswer, generateReport };
