const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');
const migrate = require('../src/db/migrate');

async function setupDb() {
  await migrate();
}

async function resetDb() {
  await pool.query('TRUNCATE users RESTART IDENTITY CASCADE');
}

async function closeDb() {
  await pool.end();
}

let userCounter = 0;

// Registers a fresh user and returns { token, user, auth } where auth is the header value.
async function createUser(overrides = {}) {
  userCounter += 1;
  const body = {
    name: 'Test User',
    email: `user${userCounter}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`Could not create test user: ${res.body.error}`);
  return { ...res.body, auth: `Bearer ${res.body.token}` };
}

function addReading(auth, reading) {
  return request(app).post('/api/readings').set('Authorization', auth).send(reading);
}

module.exports = { app, setupDb, resetDb, closeDb, createUser, addReading };
