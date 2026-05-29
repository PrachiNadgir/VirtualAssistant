# VirtualAssistant — Local Run & Env

Minimal instructions to run the project locally and required environment variables.

## Required environment variables (Backend)
- `GEMINI_API_KEY` — API key for Google Generative Language (Gemini). Set in a `.env` file or your environment.
- `MONGO_URI` — MongoDB connection string for user persistence.
- Any other vars your existing `Backend/index.js` expects (e.g. session secret, cloudinary credentials).

## Run locally

1. Backend

```bash
cd Backend
npm install
# create .env with GEMINI_API_KEY and MONGO_URI
npm run dev
```

2. Frontend

```bash
cd Frontend
npm install
npm run dev
```

Notes:
- The frontend calls the backend at the `serverURL` defined in the frontend `userContext` (`Frontend/src/Context/userContext.jsx`). In this project, the backend defaults to `http://localhost:3000`, so start the backend first and keep that URL unless you override `VITE_API_URL`.
- Browser speech recognition requires a supported browser (Chromium-based browsers or Safari with Web Speech API). If speech is not supported, a typed input fallback is shown.
- Keep `GEMINI_API_KEY` secret — do not expose it to clients.
