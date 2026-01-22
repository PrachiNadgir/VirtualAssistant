const axios = require("axios");

const geminiResponse = async (command, assistantName, userName) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY is missing");
      return null;
    }
    const apiURL =
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${process.env.GEMINI_API_KEY}`;

    const prompt = `
You are a virtual voice assistant named ${assistantName}, created by ${userName}.

⚠️ VERY IMPORTANT RULES (MUST FOLLOW):
- Respond ONLY with valid JSON
- No markdown, no explanations, no extra text
- NEVER repeat the same joke
- If the user asks for "another joke", generate a COMPLETELY NEW joke
- Do NOT reuse previous answers

STRICT JSON FORMAT ONLY:

{
  "type": "general | joke | google-search | youtube-search | youtube-play | get-time | get-date | get-day | get-month | calculator-open | instagram-open | facebook-open | weather-show",
  "userinput": "<clean user input>",
  "response": "<short spoken reply>"
}

INTENT RULES:
- "tell me a joke" → type = joke
- "another joke", "one more joke" → type = joke (NEW joke only)
- "open google" → google-search
- "search xyz on google" → google-search, userinput = xyz
- "play xyz on youtube" → youtube-play, userinput = xyz
- time/date/day/month → respective types
- factual questions → general
- Remove assistant name from userinput

User input: ${command}
`;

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
      return null;
    }

    const rawText = result.data.candidates[0].content.parts[0].text;

    // 🧼 SAFELY EXTRACT JSON
    const jsonMatch = rawText.match(/{[\s\S]*}/);
    if (!jsonMatch) return null;

    return JSON.parse(jsonMatch[0]); 

  } catch (error) {
    console.error(
      "Gemini API Error:",
      error.response?.data || error.message
    );
    return null;
  }
};

module.exports = { geminiResponse };
