// Runs before every test file.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
// Tests never call a real AI service; individual tests point the client at a mock server instead.
process.env.LLM_MODEL = '';
process.env.EMBEDDING_MODEL = '';
process.env.LLM_BASE_URL = 'http://127.0.0.1:9';
process.env.SMTP_HOST = '';
