require('dotenv').config({ quiet: true });

const isTest = process.env.NODE_ENV === 'test';

const config = {
  port: Number(process.env.PORT) || 4000,
  databaseUrl: isTest ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  timeZone: process.env.APP_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone,

  // Redis is optional. Without REDIS_URL the API still works: reports are just not cached,
  // and the reminder worker cannot run.
  redisUrl: process.env.REDIS_URL || '',
  testRedisUrl: process.env.TEST_REDIS_URL || '',
  reportCacheTtlSeconds: Number(process.env.REPORT_CACHE_TTL_SECONDS) || 3600,
  // When the daily reminder job runs (cron pattern, in APP_TIMEZONE). Default: every day at 20:00.
  reminderCron: process.env.REMINDER_CRON || '0 20 * * *',

  // Public URL of the web app, used for links in emails
  appUrl: process.env.APP_URL || 'http://localhost:5173',

  // Email for doctor alerts. Without SMTP_HOST, emails are logged instead of sent.
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Sweety <no-reply@sweety.local>',
  },

  // AI assistant: any OpenAI-compatible API (OpenAI, Groq, Together, local Ollama...).
  // Without LLM_MODEL the assistant still works, answering with the matching knowledge-base passages.
  llm: {
    baseUrl: (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    apiKey: process.env.LLM_API_KEY || '',
    model: process.env.LLM_MODEL || '',
    embeddingModel: process.env.EMBEDDING_MODEL || '',
    timeoutMs: Number(process.env.LLM_TIMEOUT_MS) || 30000,
  },
  emergencyNumber: process.env.EMERGENCY_NUMBER || '112',
};

if (!config.databaseUrl) {
  throw new Error(
    `${isTest ? 'TEST_DATABASE_URL' : 'DATABASE_URL'} is not set. Copy .env.example to .env and fill it in.`
  );
}

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET is not set. Copy .env.example to .env and fill it in.');
}

module.exports = config;
