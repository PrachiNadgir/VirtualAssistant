const dotenv = require("dotenv");

dotenv.config();

function isLikelyGeminiKey(value) {
  return typeof value === "string" && /^AIza[0-9A-Za-z\-_]{20,}$/.test(value.trim());
}

function validateRuntimeEnvironment() {
  const warnings = [];
  const geminiKey = process.env.GEMINI_API_KEY;
  const azureEndpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const azureKey = process.env.AZURE_OPENAI_API_KEY;
  const azureDeployment = process.env.AZURE_OPENAI_DEPLOYMENT;

  if (geminiKey) {
    if (!isLikelyGeminiKey(geminiKey)) {
      warnings.push("Invalid Gemini key format detected. Falling back to Azure/local assistant routing when needed.");
    }
    if (process.env.USE_MOCK_GEMINI === "true") {
      process.env.USE_MOCK_GEMINI = "false";
      warnings.push("USE_MOCK_GEMINI was disabled automatically because GEMINI_API_KEY is present.");
    }
  } else {
    warnings.push("Missing GEMINI_API_KEY. Assistant routing will use local fallback behavior.");
  }

  if (!azureEndpoint) {
    warnings.push("Missing Azure OpenAI endpoint. Azure fallback will be unavailable.");
  }
  if (!azureKey) {
    warnings.push("Missing Azure OpenAI API key. Azure fallback will be unavailable.");
  }
  if (!azureDeployment) {
    warnings.push("Missing Azure OpenAI deployment name. Azure fallback will be unavailable.");
  }

  if (!process.env.JWT_SECRET) {
    warnings.push("Missing JWT_SECRET. Authentication tokens cannot be signed safely.");
  }
  if (!process.env.MONGODB_URI && !process.env.MONGO_URI) {
    warnings.push("Missing MongoDB URI. The app will use the local JSON user store.");
  }

  if (warnings.length) {
    console.warn("Runtime environment validation warnings:");
    warnings.forEach((warning) => console.warn(`- ${warning}`));
  }

  return {
    geminiKeyPresent: Boolean(geminiKey),
    geminiKeyValid: isLikelyGeminiKey(geminiKey),
    useMockGemini: process.env.USE_MOCK_GEMINI === "true",
    azureReady: Boolean(azureEndpoint && azureKey && azureDeployment),
  };
}

module.exports = { validateRuntimeEnvironment };