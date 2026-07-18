const axios = require("axios");

const buildAssistantPrompt = (command, assistantName, userName, timezone) => {
  const currentDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: timezone || "Asia/Kolkata",
  }).format(new Date());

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

Examples:
- "open youtube" -> { "type": "open-url", "targetUrl": "https://www.youtube.com", "userinput": "youtube", "response": "Opening YouTube right away." }
- "search for space photography on google" -> { "type": "open-url", "targetUrl": "https://www.google.com/search?q=space%20photography", "userinput": "space photography", "response": "Searching Google for space photography." }
- "play lofi beats on youtube" -> { "type": "open-url", "targetUrl": "https://www.youtube.com/results?search_query=lofi+beats", "userinput": "lofi beats", "response": "Looking up lofi beats on YouTube." }
- "open github" -> { "type": "open-url", "targetUrl": "https://github.com", "userinput": "github", "response": "Launching GitHub." }
- "search stackoverflow for react hooks" -> { "type": "open-url", "targetUrl": "https://stackoverflow.com/search?q=react+hooks", "userinput": "react hooks", "response": "Checking StackOverflow." }
- "what is photosynthesis" -> { "type": "general", "targetUrl": "", "userinput": "photosynthesis", "response": "Photosynthesis is the process plants use to turn sunlight, water, and carbon dioxide into sugar for energy. It also releases oxygen, which is why plants are so important for life on Earth." }
- "tell me a joke" -> { "type": "general", "targetUrl": "", "userinput": "joke", "response": "Why don't scientists trust atoms? Because they make up everything!" }

User input: ${command}
`;
};

const parseJsonResponse = (rawText) => {
  if (!rawText) return null;

  const jsonMatch = rawText.match(/{[\s\S]*}/);
  if (!jsonMatch) return null;

  return JSON.parse(jsonMatch[0]);
};

const normalizeAssistantResult = (result, fallbackCommand = "") => {
  if (!result || typeof result !== "object") return null;

  const type = result.type === "open-url" ? "open-url" : "general";
  return {
    type,
    targetUrl: type === "open-url" && result.targetUrl ? String(result.targetUrl) : "",
    userinput: result.userinput || fallbackCommand,
    response: result.response || "",
    sources: Array.isArray(result.sources) ? result.sources : [],
  };
};

const extractGeminiSources = (candidate) => {
  const chunks = candidate?.groundingMetadata?.groundingChunks || [];
  return chunks
    .map((chunk) => chunk.web)
    .filter((web) => web?.uri)
    .map((web) => ({
      title: web.title || web.uri,
      uri: web.uri,
    }))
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

const azureOpenAIResponse = async (command, assistantName, userName, timezone) => {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;

  if (!endpoint || !apiKey || !deployment) {
    console.error("Azure OpenAI config is missing", {
      hasEndpoint: Boolean(endpoint),
      hasApiKey: Boolean(apiKey),
      hasDeployment: Boolean(deployment),
    });
    return null;
  }

  try {
    const apiURL = `${buildAzureV1BaseURL(endpoint)}responses`;

    const result = await axios.post(
      apiURL,
      {
        model: deployment,
        instructions: buildAssistantPrompt(command, assistantName, userName, timezone),
        input: command,
        temperature: 0.9,
        top_p: 0.95,
        max_output_tokens: 700
      },
      {
        headers: {
          "Content-Type": "application/json",
          "api-key": apiKey
        }
      }
    );

    const rawText = extractResponseText(result.data);
    return normalizeAssistantResult(parseJsonResponse(rawText), command);
  } catch (error) {
    console.error(
      "Azure OpenAI API Error:",
      error.response?.data || error.message
    );
    return null;
  }
};

const geminiResponse = async (command, assistantName, userName, timezone) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY is missing");
      return azureOpenAIResponse(command, assistantName, userName, timezone);
    }
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
    const apiURL = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const prompt = buildAssistantPrompt(command, assistantName, userName, timezone);

    const result = await axios.post(
      apiURL,
      {
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature: 0.9,
          topP: 0.95,
          topK: 40,
          maxOutputTokens: 700
        },
        tools: [{ google_search: {} }]
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        }
      }
    );

    if (!result.data?.candidates?.length) {
      return null;
    }

    const candidate = result.data.candidates[0];
    const rawText = candidate.content?.parts?.map((part) => part.text || "").join("");
    const parsed = normalizeAssistantResult(parseJsonResponse(rawText), command);
    if (parsed) {
      parsed.sources = extractGeminiSources(candidate);
      return parsed;
    }

    return azureOpenAIResponse(command, assistantName, userName, timezone);
  } catch (error) {
    console.error(
      "Gemini API Error:",
      error.response?.data || error.message
    );
    return azureOpenAIResponse(command, assistantName, userName, timezone);
  }
};

module.exports = { geminiResponse };
