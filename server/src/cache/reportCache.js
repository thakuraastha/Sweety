// Caches report results in Redis. Every report for a user is cleared as soon as
// one of that user's readings is added, edited or deleted, so results are never stale.
// If Redis is not configured or not reachable, reports are simply computed from the database.
const config = require('../config');
const { RedisStore } = require('./stores');

let store; // undefined = not created yet, null = caching disabled
let warned = false;

function getStore() {
  if (store === undefined) {
    // Tests choose their own store with setStore()
    store = config.redisUrl && process.env.NODE_ENV !== 'test' ? new RedisStore(config.redisUrl) : null;
  }
  return store;
}

function setStore(newStore) {
  store = newStore;
}

function warnOnce(err) {
  if (warned || process.env.NODE_ENV === 'test') return;
  warned = true;
  console.warn(`Report cache unavailable, using the database directly (${err.message})`);
}

const reportKey = (userId, type, date) => `sweety:report:${userId}:${type}:${date}`;

/**
 * Returns { value, cache } where cache is 'HIT', 'MISS', or 'OFF' (no cache configured / unreachable).
 */
async function getOrCompute({ userId, type, date }, compute) {
  const current = getStore();
  if (!current) return { value: await compute(), cache: 'OFF' };

  const key = reportKey(userId, type, date);
  try {
    const cached = await current.get(key);
    if (cached !== null) {
      warned = false;
      return { value: cached, cache: 'HIT' };
    }
  } catch (err) {
    warnOnce(err);
    return { value: await compute(), cache: 'OFF' };
  }

  const value = await compute();
  try {
    await current.set(key, value, { ttlSeconds: config.reportCacheTtlSeconds, userId });
  } catch (err) {
    warnOnce(err);
  }
  return { value, cache: 'MISS' };
}

async function invalidateUser(userId) {
  const current = getStore();
  if (!current) return;
  try {
    await current.invalidateUser(userId);
  } catch (err) {
    warnOnce(err);
  }
}

function isEnabled() {
  return Boolean(getStore());
}

async function close() {
  if (store) await store.close();
  store = undefined;
}

module.exports = { getOrCompute, invalidateUser, setStore, isEnabled, close, reportKey };
