// Adds one reminder job right now (instead of waiting for the daily schedule) and waits for the worker.
// Usage: npm run reminders:run              (today)
//        npm run reminders:run -- 2026-12-09 (a specific date)
const { QueueEvents } = require('bullmq');
const config = require('../config');
const { createConnection, createQueue, QUEUE_NAME } = require('./reminderQueue');
const { isValidDateString } = require('../utils/dates');

async function main() {
  if (!config.redisUrl) throw new Error('REDIS_URL is not set.');
  const date = process.argv[2];
  if (date && !isValidDateString(date)) throw new Error('Date must be YYYY-MM-DD.');

  // BullMQ doesn't close connections it was given, so keep them to close at the end.
  const queueConnection = createConnection(config.redisUrl);
  const eventsConnection = createConnection(config.redisUrl);
  const queue = createQueue(queueConnection);
  const events = new QueueEvents(QUEUE_NAME, { connection: eventsConnection });
  await events.waitUntilReady();

  const job = await queue.add('daily-reminder', date ? { date } : {});
  console.log(`Added job ${job.id}${date ? ` for ${date}` : ''}. Waiting for the worker…`);

  try {
    const result = await job.waitUntilFinished(events, 15000);
    console.log(`Done: ${result.reminded} reminder(s) logged for ${result.date}.`);
  } catch (err) {
    console.error(`No result yet (${err.message}). Is the worker running? Start it with: npm run worker`);
    process.exitCode = 1;
  } finally {
    await events.close();
    await queue.close();
    await Promise.all([queueConnection.quit(), eventsConnection.quit()]);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
