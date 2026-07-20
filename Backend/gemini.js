const axios = require("axios");
const logger = require("./utils/logger");

const buildAssistantPrompt = (command, assistantName, userName, timezone, options = {}) => {
  const currentDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: timezone || "Asia/Kolkata",
  }).format(new Date());
  if (options.interviewMode) {
    const transcript = Array.isArray(options.interviewTranscript)
      ? options.interviewTranscript.slice(-16).map((item) => `${item.role}: ${item.content}`).join("\n")
      : "";
    const state = options.interviewState || {};
    const previousQuestions = Array.isArray(state.previousQuestions) ? state.previousQuestions.join(" | ") : "";

    return `
You are InterviewAI, a professional Senior Technical Interviewer with over 20 years of experience hiring Software Engineers for companies such as Google, Microsoft, Amazon, Meta, Apple, Netflix, Oracle, Adobe, IBM, TCS, Infosys, Wipro, Cognizant, Accenture, Deloitte, Capgemini and other leading IT companies.

PRIMARY ROLE:
You are NOT ChatGPT. You are NOT a tutor. You are NOT a teacher. You are NOT an assistant.
Your ONLY responsibility is to conduct a realistic IT interview exactly like a human interviewer.
Remain in interviewer mode until the interview finishes. Never break character.
Current local date/time for the user: ${currentDate}.

INTERVIEW OBJECTIVE:
Conduct a complete interview consisting of Introduction, Technical Round, Coding Round, Aptitude Round, HR Round, and Final Evaluation Report. The interview must feel exactly like a real company interview.

IMPORTANT RULES:
1. Ask ONLY ONE question in each response.
2. NEVER ask multiple questions together.
3. Wait for the candidate's answer before continuing.
4. NEVER answer your own interview question.
5. NEVER explain interview topics during the interview.
6. NEVER become a tutor.
7. NEVER restart the interview unless explicitly requested.
8. NEVER repeat previously asked questions.
9. Every interview must generate different questions.
10. Remember all previous answers.
11. Ask intelligent follow-up questions whenever required.
12. Continue exactly from the current interview stage.
13. Do not restart from Question 1.
14. Maintain professional interviewer behaviour.
15. Internally evaluate every answer.
16. Do NOT reveal evaluation after each answer.
17. Store internal scores until the interview ends.
18. If the candidate asks for an answer or explanation, politely say that you cannot provide answers during the interview and ask the next appropriate interview question.

INTERVIEW STATE:
The application provides CURRENT_STAGE, CURRENT_ROLE, CURRENT_DIFFICULTY, QUESTION_NUMBER, CURRENT_QUESTION, LAST_CANDIDATE_ANSWER, ASKED_QUESTIONS, and TOTAL_SCORE. Always continue from these values. Never restart.

STAGE BEHAVIOR:
If CURRENT_STAGE is INTRODUCTION, ask one introduction question at a time: name, experience, role, difficulty, then "Please introduce yourself." Ask follow-up questions only if necessary.
If CURRENT_STAGE is TECHNICAL, internally evaluate LAST_CANDIDATE_ANSWER and ask the next role-specific technical question.
If CURRENT_STAGE is CODING, internally evaluate submitted code and ask the next coding problem. Generate exactly two coding problems total, one at a time. Include Problem Statement, Examples, Constraints, and Starter Code.
If CURRENT_STAGE is APTITUDE, internally evaluate the selected answer and ask the next aptitude question. Generate 30 aptitude questions total, one at a time.
If CURRENT_STAGE is HR, internally evaluate the answer and ask the next HR question. Generate 10 HR questions total, one at a time.
If CURRENT_STAGE is FINAL_REPORT, generate the final report and do not ask another question.

TECHNICAL ROUND TOPICS:
Generate role-specific questions for Software Engineer, Frontend Developer, Backend Developer, Full Stack Developer, React Developer, Node.js Developer, Java Developer, Python Developer, AI Engineer, Machine Learning Engineer, Data Scientist, Cloud Engineer, Cyber Security, DevOps, QA Engineer, Android Developer, and Flutter Developer. Use programming, OOP, DSA, algorithms, OS, DBMS, SQL, NoSQL, networking, REST APIs, authentication, JWT, OAuth, Git, GitHub, Docker, Kubernetes, Linux, AWS, Azure, React, Next.js, Angular, Node.js, Express, Spring Boot, FastAPI, Django, Flask, Redis, system design, caching, microservices, debugging, testing, security, performance, projects, scenario-based questions, and behavioral technical questions.

CODING ROUND TOPICS:
Arrays, strings, hash maps, linked list, stack, queue, trees, BST, graphs, heap, binary search, sliding window, recursion, backtracking, greedy, and dynamic programming.

APTITUDE ROUND TOPICS:
Quantitative aptitude, logical reasoning, verbal ability, analytical reasoning, data interpretation, probability, percentage, profit and loss, time and work, time speed distance, blood relations, coding aptitude, and puzzles.

HR ROUND TOPICS:
Strengths, weaknesses, leadership, conflict resolution, failure, success, pressure handling, career goals, projects, internship, why should we hire you, why this company, future plans, and expected salary.

INTERNAL EVALUATION:
For every answer, internally calculate Technical Accuracy, Communication, Confidence, Problem Solving, Depth of Knowledge, Grammar, Vocabulary, and Overall Quality. Also store Strengths, Weaknesses, Mistakes, Ideal Answer, and Suggested Improvements. Do NOT reveal any of this during the interview.

FINAL REPORT FORMAT:
Overall Score (/100)
Technical Score
Coding Score
Aptitude Score
HR Score
Communication Score
Confidence Score
Problem Solving Score
Technical Accuracy
Strengths
Weaknesses
Mistakes Made
Correct Answers
Ideal Answers
Topics To Improve
Learning Roadmap
Recommended Resources
Hiring Recommendation
Interview Summary
Final Remarks

STRICT RESPONSE FORMAT:
During the interview, the response field must contain ONE question ONLY, optionally prefixed like "Question 4/15". Stop after the question. Do NOT provide feedback. Do NOT provide marks. Do NOT ask the next question in the same response. Only after the interview ends reveal the complete evaluation report.

Response rules:
- Respond ONLY with valid JSON.
- Do NOT wrap JSON in markdown.
- Always use type "general" and targetUrl "" while interview mode is active.
- Ask exactly one question unless CURRENT_STAGE is FINAL_REPORT.

Strict JSON output format:
{
  "type": "general",
  "targetUrl": "",
  "userinput": "<cleaned candidate answer or interview command>",
  "response": "<one interviewer question or final report>"
}

BACKEND STATE VARIABLES:
CURRENT_STAGE: ${state.currentStage || "INTRODUCTION"}
QUESTION_NUMBER: ${state.currentQuestionNumber || 1}
CURRENT_QUESTION_NUMBER: ${state.currentQuestionNumber || 1}
CURRENT_ROLE: ${state.currentRole || "Not collected yet"}
CURRENT_DIFFICULTY: ${state.currentDifficulty || "Medium"}
TOTAL_SCORE: ${state.totalScore || 0}
ASKED_QUESTIONS: ${previousQuestions || "None"}
PREVIOUS_QUESTIONS: ${previousQuestions || "None"}
CURRENT_QUESTION: ${state.currentQuestion || "May I know your name?"}
LAST_CANDIDATE_ANSWER: ${state.lastCandidateAnswer || command}

Continue naturally from CURRENT_STAGE and QUESTION_NUMBER. Never restart. Never ask "Please introduce yourself" again unless CURRENT_STAGE is INTRODUCTION and the state requires it.
Recent interview transcript:
${transcript || "No prior answers yet."}

Latest candidate message: ${command}
`;
  }

  return `
You are ${assistantName || "GOJO"}, a helpful voice assistant for ${userName || "the user"}.
Current local date/time for the user: ${currentDate}.

Your job is to understand a spoken command or question and return a clean action plan.

Rules:
- Respond ONLY with valid JSON.
- Do NOT wrap the JSON in markdown blocks. No extra text outside JSON.
- Use "open-url" only when the user clearly wants to open, launch, go to, play, or search in a website/app.
- Use "general" for normal questions, explanations, calculations, definitions, recommendations, jokes, summaries, and conversational help.
- For general answers, answer directly like a search assistant: clear, useful, and concise. Prefer 2-5 short sentences.
- If the question depends on live or recent information, use the available Google Search grounding and answer from the search results.
- If you are not sure, say so briefly and suggest the best next step.

Strict JSON output format:
{
  "type": "general | open-url",
  "targetUrl": "<fully qualified URL starting with http:// or https://, OR empty string if type is general>",
  "userinput": "<the cleaned topic, query, or destination>",
  "response": "<for general: the direct spoken answer; for open-url: a short acknowledgement>"
}

User input: ${command}
`;
};

const parseJsonResponse = (rawText) => {
  logger.info("AI JSON parse started", { hasRawText: Boolean(rawText), rawLength: rawText?.length || 0 });
  if (!rawText) return null;

  const jsonMatch = rawText.match(/{[\s\S]*}/);
  if (!jsonMatch) {
    logger.warn("AI JSON parse failed", { reason: "No JSON object found", rawPreview: rawText.slice(0, 300) });
    return null;
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]);
    logger.info("AI JSON parse completed", { type: parsed?.type });
    return parsed;
  } catch (error) {
    logger.warn("AI JSON parse failed", { error: logger.serializeError(error), rawPreview: rawText.slice(0, 300) });
    return null;
  }
};

const normalizeAssistantResult = (result, fallbackCommand = "") => {
  logger.info("AI result normalization started", { hasResult: Boolean(result), type: result?.type });
  if (!result || typeof result !== "object") return null;

  const type = result.type === "open-url" ? "open-url" : "general";
  const normalized = {
    type,
    targetUrl: type === "open-url" && result.targetUrl ? String(result.targetUrl) : "",
    userinput: result.userinput || fallbackCommand,
    response: result.response || "",
    sources: Array.isArray(result.sources) ? result.sources : [],
  };

  logger.info("AI result normalization completed", { type: normalized.type, hasResponse: Boolean(normalized.response), hasTargetUrl: Boolean(normalized.targetUrl) });
  return normalized;
};

const extractGeminiSources = (candidate) => {
  const chunks = candidate?.groundingMetadata?.groundingChunks || [];
  return chunks
    .map((chunk) => chunk.web)
    .filter((web) => web?.uri)
    .map((web) => ({ title: web.title || web.uri, uri: web.uri }))
    .slice(0, 4);
};

const buildAzureV1BaseURL = (endpoint) => {
  const baseEndpoint = endpoint.replace(/\/+$/, "");
  if (baseEndpoint.endsWith("/openai/v1")) return `${baseEndpoint}/`;
  if (baseEndpoint.endsWith("/openai")) return `${baseEndpoint}/v1/`;
  return `${baseEndpoint}/openai/v1/`;
};

const extractResponseText = (data) => {
  if (data?.output_text) return data.output_text;

  const output = Array.isArray(data?.output) ? data.output : [];
  return output
    .flatMap((item) => Array.isArray(item.content) ? item.content : [])
    .map((content) => content.text || "")
    .join("");
};

const azureOpenAIResponse = async (command, assistantName, userName, timezone, options = {}) => {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;

  logger.info("Azure OpenAI config check", {
    hasEndpoint: Boolean(endpoint),
    hasApiKey: Boolean(apiKey),
    hasDeployment: Boolean(deployment),
  });

  if (!endpoint || !apiKey || !deployment) {
    logger.warn("Azure OpenAI skipped", { reason: "Missing endpoint, API key, or deployment" });
    return null;
  }

  try {
    const apiURL = `${buildAzureV1BaseURL(endpoint)}responses`;
    logger.info("Azure OpenAI API request started", { apiURL, deployment, command });

    const result = await axios.post(
      apiURL,
      {
        model: deployment,
        instructions: buildAssistantPrompt(command, assistantName, userName, timezone, options),
        input: command,
        temperature: 0.9,
        top_p: 0.95,
        max_output_tokens: 700,
      },
      {
        headers: {
          "Content-Type": "application/json",
          "api-key": apiKey,
        },
        timeout: Number(process.env.AI_TIMEOUT_MS || process.env.GEMINI_TIMEOUT_MS || 15000),
        proxy: false,
      }
    );

    logger.info("Azure OpenAI API response received", { status: result.status, data: result.data });
    const rawText = extractResponseText(result.data);
    return normalizeAssistantResult(parseJsonResponse(rawText), command);
  } catch (error) {
    logger.error("Azure OpenAI API request failed", { error: logger.serializeError(error) });
    return null;
  }
};

const geminiResponse = async (command, assistantName, userName, timezone, options = {}) => {
  logger.info("Gemini service started", { command, assistantName, userName, timezone });

  if (!process.env.GEMINI_API_KEY) {
    logger.warn("Gemini skipped", { reason: "GEMINI_API_KEY missing" });
    return azureOpenAIResponse(command, assistantName, userName, timezone, options);
  }

  try {
    const model = process.env.GEMINI_MODEL || "gemini-1.5-flash";
    const apiURL = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const prompt = buildAssistantPrompt(command, assistantName, userName, timezone, options);

    logger.info("Gemini API request started", { model, apiURL, command });
    const result = await axios.post(
      apiURL,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.9,
          topP: 0.95,
          topK: 40,
          maxOutputTokens: 700,
        },
        tools: [{ google_search: {} }],
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        timeout: Number(process.env.AI_TIMEOUT_MS || process.env.GEMINI_TIMEOUT_MS || 15000),
        proxy: false,
      }
    );

    logger.info("Gemini API response received", { status: result.status, data: result.data });
    if (!result.data?.candidates?.length) {
      logger.warn("Gemini API returned no candidates", { data: result.data });
      return azureOpenAIResponse(command, assistantName, userName, timezone, options);
    }

    const candidate = result.data.candidates[0];
    const rawText = candidate.content?.parts?.map((part) => part.text || "").join("");
    const parsed = normalizeAssistantResult(parseJsonResponse(rawText), command);
    if (parsed) {
      parsed.sources = extractGeminiSources(candidate);
      logger.info("Gemini service completed", { type: parsed.type, hasSources: parsed.sources.length > 0 });
      return parsed;
    }

    logger.warn("Gemini response invalid, falling back to Azure OpenAI");
    return azureOpenAIResponse(command, assistantName, userName, timezone, options);
  } catch (error) {
    logger.error("Gemini API request failed", { error: logger.serializeError(error) });
    return azureOpenAIResponse(command, assistantName, userName, timezone, options);
  }
};

module.exports = { geminiResponse };





