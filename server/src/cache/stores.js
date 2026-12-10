const Redis = require('ioredis');

// Each cached report key is also added to a per-user set, so all of a user's
// reports can be removed at once when one of their readings changes.
const userIndexKey = (prefix, userId) => `${prefix}:report-keys:${userId}`;

class RedisStore {
  constructor(url, { prefix = 'sweety' } = {}) {
    this.prefix = prefix;
    // Fail fast instead of queueing commands while Redis is down,
    // so the API falls back to the database straight away.
    this.client = new Redis(url, { maxRetriesPerRequest: 1, enableOfflineQueue: false });
    this.client.on('error', () => {}); // errors are handled where commands are called
  }

  // Resolves once connected. Requests made before that simply skip the cache.
  waitUntilReady() {
    if (this.client.status === 'ready') return Promise.resolve();
    return new Promise((resolve, reject) => {
      this.client.once('ready', resolve);
      this.client.once('end', () => reject(new Error('Redis connection closed')));
    });
  }

  async get(key) {
    const raw = await this.client.get(key);
    return raw === null ? null : JSON.parse(raw);
  }

  async set(key, value, { ttlSeconds, userId }) {
    const index = userIndexKey(this.prefix, userId);
    await this.client
      .multi()
      .set(key, JSON.stringify(value), 'EX', ttlSeconds)
      .sadd(index, key)
      .expire(index, ttlSeconds)
      .exec();
  }

  async invalidateUser(userId) {
    const index = userIndexKey(this.prefix, userId);
    const keys = await this.client.smembers(index);
    await this.client.del(...keys, index);
  }

  async close() {
    await this.client.quit();
  }
}

// Same interface, kept in memory. Used by the tests.
class MemoryStore {
  constructor() {
    this.values = new Map();
    this.userKeys = new Map();
  }

  async get(key) {
    return this.values.has(key) ? structuredClone(this.values.get(key)) : null;
  }

  async set(key, value, { userId }) {
    this.values.set(key, structuredClone(value));
    if (!this.userKeys.has(userId)) this.userKeys.set(userId, new Set());
    this.userKeys.get(userId).add(key);
  }

  async invalidateUser(userId) {
    for (const key of this.userKeys.get(userId) || []) this.values.delete(key);
    this.userKeys.delete(userId);
  }

  async close() {}
}

module.exports = { RedisStore, MemoryStore };
