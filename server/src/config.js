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
