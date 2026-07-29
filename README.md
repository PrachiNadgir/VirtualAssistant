# AI Interview Preparation Platform

This project now functions as an AI-driven interview preparation platform for candidates preparing for technical, coding, and behavioral interviews.

## What the platform offers
- Adaptive mock interviews with role-based prompts
- AI-generated feedback and a final interview report
- A polished dashboard for practice sessions and interview readiness

## Required environment variables (Backend)
- `GEMINI_API_KEY` — API key for Google Generative Language (Gemini). Set in a `.env` file or your environment.
- `MONGO_URI` — MongoDB connection string for user persistence.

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
- The frontend calls the backend at the `serverURL` defined in the frontend `userContext` (`Frontend/src/Context/userContext.jsx`). Ensure that value points to your running backend (e.g., `http://localhost:5000`).
- Keep `GEMINI_API_KEY` secret — do not expose it to clients.
