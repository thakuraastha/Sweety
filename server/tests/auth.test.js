const request = require('supertest');
const { app, setupDb, resetDb, closeDb } = require('./helpers');
const pool = require('../src/db/pool');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(closeDb);

const newUser = { name: 'Asha', email: 'Asha@Example.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
  test('creates a user, returns a token and never stores the plain password', async () => {
    const res = await request(app).post('/api/auth/register').send(newUser);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({ id: 1, name: 'Asha', email: 'asha@example.com', role: 'patient' });

    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = 1');
    expect(rows[0].password_hash).not.toBe(newUser.password);
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/); // bcrypt hash
  });

  test('rejects a duplicate email (case insensitive)', async () => {
    await request(app).post('/api/auth/register').send(newUser);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...newUser, email: 'asha@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('An account with this email already exists.');
  });

  test('can register a doctor account', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...newUser, email: 'dr@example.com', role: 'doctor' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('doctor');
  });

  test('rejects an unknown role', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...newUser, role: 'admin' });

    expect(res.status).toBe(400);
    expect(res.body.errors.role).toBe('Please choose patient or doctor.');
  });

  test('validates name, email and password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: ' ', email: 'not-an-email', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({
      name: 'Please enter your name.',
      email: 'Please enter a valid email address.',
      password: 'Password must be at least 8 characters.',
    });
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => request(app).post('/api/auth/register').send(newUser));

  test('logs in with the correct password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${res.body.token}`);
    expect(me.body.user.email).toBe('asha@example.com');
  });

  test('rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password.');
  });
});

describe('protected routes', () => {
  test('require a valid token', async () => {
    const noToken = await request(app).get('/api/readings');
    expect(noToken.status).toBe(401);

    const badToken = await request(app).get('/api/readings').set('Authorization', 'Bearer abc.def.ghi');
    expect(badToken.status).toBe(401);
  });
});
