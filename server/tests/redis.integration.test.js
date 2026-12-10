// These tests use a real Redis server. They run only when TEST_REDIS_URL is set
// (e.g. redis://localhost:6379/1) and are skipped otherwise.
const { QueueEvents } = require('bullmq');
const config = require('../src/config');
const { setupDb, resetDb, closeDb, createUser, addReading } = require('./helpers');
const pool = require('../src/db/pool');
const { RedisStore } = require('../src/cache/stores');
const { createConnection, createQueue, createWorker, QUEUE_NAME } = require('../src/jobs/reminderQueue');

const describeIfRedis = config.testRedisUrl ? describe : describe.skip;

describeIfRedis('with a real Redis server', () => {
  beforeAll(setupDb);
  beforeEach(resetDb);
  afterAll(closeDb);

  test('RedisStore stores, expires and clears a user’s cached reports', async () => {
    const store = new RedisStore(config.testRedisUrl, { prefix: `sweety-test-${Date.now()}` });
    try {
      await store.waitUntilReady();
      const key = `${store.prefix}:report:1:daily:2026-10-15`;
      await store.set(key, { stats: { count: 2 } }, { ttlSeconds: 60, userId: 1 });

      expect(await store.get(key)).toEqual({ stats: { count: 2 } });
      const ttl = await store.client.ttl(key);
      expect(ttl).toBeGreaterThan(0);
      expect(ttl).toBeLessThanOrEqual(60);

      await store.invalidateUser(1);
      expect(await store.get(key)).toBeNull();
    } finally {
      await store.close();
    }
  });

  test('a reminder job added to the BullMQ queue is processed by the worker', async () => {
    const prefix = `sweety-test-${Date.now()}`;
    const connections = [1, 2, 3].map(() => createConnection(config.testRedisUrl));
    const queue = createQueue(connections[0], { prefix });
    const worker = createWorker(connections[1], { prefix });
    const events = new QueueEvents(QUEUE_NAME, { connection: connections[2], prefix });

    try {
      const patient = await createUser({ name: 'Asha' });
      await addReading(patient.auth, { date: '2026-10-15', slot: 'after_lunch', value: 150 });
      await events.waitUntilReady();

      const job = await queue.add('daily-reminder', { date: '2026-10-15' });
      const result = await job.waitUntilFinished(events, 10000);

      expect(result).toEqual({ date: '2026-10-15', reminded: 1 });
      const { rows } = await pool.query('SELECT readings_count FROM reminder_logs');
      expect(rows).toEqual([{ readings_count: 1 }]);
    } finally {
      await worker.close();
      await events.close();
      await queue.obliterate({ force: true });
      await queue.close();
      await Promise.all(connections.map((c) => c.quit()));
    }
  });
});
