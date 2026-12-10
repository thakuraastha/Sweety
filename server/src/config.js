require('dotenv').config({ quiet: true });

const isTest = process.env.NODE_ENV === 'test';

const config = {
  port: Number(process.env.PORT) || 5000,
  databaseUrl: isTest ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  timeZone: process.env.APP_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone,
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
