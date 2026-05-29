const axios = require("axios");
const { buildLocalAssistantResponse } = require("./config/localAssistantRouter");

const buildAssistantPrompt = (command, assistantName, userName, timezone) => `
You are a high-level system routing assistant named ${assistantName}, created by ${userName}.
Current Timezone: ${timezone}.

Your primary job is to extract the user's spoken intent and convert it into a clean web destination or system execution pathway.

⚠️ ABSOLUTE RULES:
- Respond ONLY with valid JSON.
- Do NOT wrap the JSON in markdown blocks (like \`\`\`json). No text explanations.
- If the user wants to play a song, video, or music (e.g., "play stay by justin bieber", "play coding beats", "play some music"), use the type "youtube-play" and extract only the song/video title into "userinput"
- If the user wants to "open", "launch", "search", or "go to" something, you MUST resolve the best possible URL for it dynamically.
- For queries requiring computations or current events (like telling jokes, doing math, or normal chat), handle them under the "general" type.

STRICT JSON OUTPUT FORMAT:
{
  "type": "general | open-url",
  "targetUrl": "<fully qualified URL starting with http:// or https://, OR empty string if type is general>",
  "userinput": "<clean song or video name for youtube playback, otherwise empty>",
  "response": "<a short, cool assistant phrase acknowledging the action>"
}

ROUTING EXAMPLES:
- "open youtube" -> { "type": "open-url", "targetUrl": "https://www.youtube.com", "response": "Opening YouTube right away." }
- "search for space photography on google" -> { "type": "open-url", "targetUrl": "https://www.google.com/search?q=space%20photography", "response": "Searching Google for space photography." }
- "play lofi beats on youtube" -> { "type": "open-url", "targetUrl": "https://www.youtube.com/results?search_query=lofi+beats", "response": "Looking up lofi beats on YouTube." }
- "open github" -> { "type": "open-url", "targetUrl": "https://github.com", "response": "Launching GitHub." }
- "search stackoverflow for react hooks" -> { "type": "open-url", "targetUrl": "https://stackoverflow.com/search?q=react+hooks", "response": "Checking StackOverflow." }
- "tell me a joke" -> { "type": "general", "targetUrl": "", "response": "Why don't scientists trust atoms? Because they make up everything!" }
- "play radioactive by imagine dragons" -> { "type": "youtube-play", "targetUrl": "", "userinput": "radioactive imagine dragons", "response": "Playing Radioactive right now." }
- "play some lofi hip hop" -> { "type": "youtube-play", "targetUrl": "", "userinput": "lofi hip hop", "response": "Putting on some lofi hip hop." }
- "open google" -> { "type": "open-url", "targetUrl": "https://www.google.com", "userinput": "", "response": "Opening Google." }

User input: ${command}
`;

const parseJsonResponse = (rawText) => {
  if (!rawText) return null;

  const jsonMatch = rawText.match(/{[\s\S]*}/);
  if (!jsonMatch) return null;

  return JSON.parse(jsonMatch[0]);
};

const azureOpenAIResponse = async (command, assistantName, userName) => {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION || "2024-04-01-preview";

  if (!endpoint || !apiKey || !deployment) {
    return null;
  }

  try {
    const baseEndpoint = endpoint.replace(/\/+$/, "");
    const apiURL = `${baseEndpoint}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`;

    const result = await axios.post(
      apiURL,
      {
        messages: [
          {
            role: "system",
            content: buildAssistantPrompt(command, assistantName, userName)
          },
          {
            role: "user",
            content: command
          }
        ],
        temperature: 0.9,
        top_p: 0.95,
        max_tokens: 300
      },
      {
        headers: {
          "Content-Type": "application/json",
          "api-key": apiKey
        }
      }
    );

    const rawText = result.data?.choices?.[0]?.message?.content;
    return parseJsonResponse(rawText);
  } catch (error) {
    console.error(
      "Azure OpenAI API Error:",
      error.response?.data || error.message
    );
    return null;
  }
};

const geminiResponse = async (command, assistantName, userName) => {
  const timezone = process.env.DEFAULT_TIMEZONE || "Asia/Kolkata";
  const useMockGemini = process.env.USE_MOCK_GEMINI === "true" && !process.env.GEMINI_API_KEY;

  const resolveFallback = async () => {
    const azureResult = await azureOpenAIResponse(command, assistantName, userName);
    return azureResult || buildLocalAssistantResponse(command, timezone);
  };

  try {
    if (useMockGemini) {
      return buildLocalAssistantResponse(command, timezone);
    }

    if (!process.env.GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY is missing. Falling back to local assistant routing.");
      return buildLocalAssistantResponse(command, timezone);
    }
    const apiURL =
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${process.env.GEMINI_API_KEY}`;

    const prompt = buildAssistantPrompt(command, assistantName, userName);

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
          topK: 40
        }
      },
      {
        headers: {
          "Content-Type": "application/json"
        }
      }
    );

    if (
      !result.data ||
      !result.data.candidates ||
      !result.data.candidates.length
    ) {
      return resolveFallback();
    }

    const rawText = result.data.candidates[0].content.parts[0].text;
    return parseJsonResponse(rawText) || resolveFallback();

  } catch (error) {
    console.error(
      "Gemini API Error:",
      error.response?.data || error.message
    );
    return resolveFallback();
  }
};

module.exports = { geminiResponse };
