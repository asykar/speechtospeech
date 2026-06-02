export const env = {
  PORT: process.env.PORT || 3001,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  OPENAI_REALTIME_MODEL: process.env.OPENAI_REALTIME_MODEL || "gpt-realtime-2",
  OPENAI_REALTIME_VOICE: process.env.OPENAI_REALTIME_VOICE || "marin",
  DATABASE_URL: process.env.DATABASE_URL,
  FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
};

if (!env.OPENAI_API_KEY) {
  console.warn("⚠️ OPENAI_API_KEY is not set in the environment variables!");
}
if (!env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set in the environment variables!");
}
