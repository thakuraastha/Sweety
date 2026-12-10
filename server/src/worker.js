// Background worker: runs the daily reminder job. Start with `npm run worker`.
const config = require('./config');
const pool = require('./db/pool');
const { createConnection, createQueue, createWorker, scheduleDailyReminders } = require('./jobs/reminderQueue');

async function main() {
  if (!config.redisUrl) {
    console.error('REDIS_URL is not set. The reminder worker needs Redis.');
    process.exit(1);
  }

  const queueConnection = createConnection(config.redisUrl);
  const workerConnection = createConnection(config.redisUrl);
  const queue = createQueue(queueConnection);
  await scheduleDailyReminders(queue);

  const worker = createWorker(workerConnection);
  worker.on('completed', (job, result) => {
    console.log(`[worker] job ${job.id} done: ${result.reminded} reminder(s) logged for ${result.date}`);
  });
  worker.on('failed', (job, err) => {
    console.error(`[worker] job ${job?.id} failed: ${err.message}`);
  });

  console.log(`Reminder worker started. Daily job: "${config.reminderCron}" (${config.timeZone}).`);

  const shutdown = async () => {
    console.log('Stopping worker…');
    await worker.close();
    await queue.close();
    await Promise.all([queueConnection.quit(), workerConnection.quit()]);
    await pool.end();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Worker failed to start:', err.message);
  process.exit(1);
});
