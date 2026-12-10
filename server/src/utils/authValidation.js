const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const ROLES = ['patient', 'doctor'];

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateRegister(body = {}) {
  const errors = {};
  const name = clean(body.name);
  const email = clean(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  // Role is optional and defaults to patient
  const role = body.role === undefined || body.role === '' ? 'patient' : body.role;

  if (!name) errors.name = 'Please enter your name.';
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.';

  if (!email) errors.email = 'Please enter your email.';
  else if (!EMAIL_REGEX.test(email)) errors.email = 'Please enter a valid email address.';

  if (!password) errors.password = 'Please enter a password.';
  else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!ROLES.includes(role)) errors.role = 'Please choose patient or doctor.';

  return { errors, data: { name, email, password, role } };
}

function validateLogin(body = {}) {
  const errors = {};
  const email = clean(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) errors.email = 'Please enter your email.';
  if (!password) errors.password = 'Please enter your password.';

  return { errors, data: { email, password } };
}

module.exports = { validateRegister, validateLogin, MIN_PASSWORD_LENGTH, ROLES };
