const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const config = require('../config');
const HttpError = require('../utils/httpError');

const SALT_ROUNDS = 10;

function toPublicUser(row) {
  return { id: row.id, name: row.name, email: row.email };
}

function createToken(userId) {
  return jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

async function register({ name, email, password }) {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) {
    throw new HttpError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const { rows } = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
      [name, email, passwordHash]
    );
    const user = toPublicUser(rows[0]);
    return { user, token: createToken(user.id) };
  } catch (err) {
    // Two sign ups with the same email at the same moment
    if (err.code === '23505') throw new HttpError(409, 'An account with this email already exists.');
    throw err;
  }
}

async function login({ email, password }) {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const row = rows[0];

  // Same message for unknown email and wrong password, so we don't reveal which emails exist.
  const passwordMatches = row ? await bcrypt.compare(password, row.password_hash) : false;
  if (!passwordMatches) {
    throw new HttpError(401, 'Invalid email or password.');
  }

  const user = toPublicUser(row);
  return { user, token: createToken(user.id) };
}

async function getUserById(id) {
  const { rows } = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [id]);
  if (!rows[0]) throw new HttpError(401, 'Your account no longer exists. Please sign up again.');
  return toPublicUser(rows[0]);
}

module.exports = { register, login, getUserById };
