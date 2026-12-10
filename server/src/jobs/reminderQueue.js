// BullMQ setup for the daily reminder job.
const { Queue, Worker } = require('bullmq');
const Redis = require('ioredis');
const config = require('../config');
const { logDailyReminders } = require('../services/reminderService');
const { todayInTimeZone } = require('../utils/dates');

const QUEUE_NAME = 'daily-reminders';
const SCHEDULER_ID = 'daily-reminder';

// BullMQ needs maxRetriesPerRequest: null on its connections.
function createConnection(url) {
  return new Redis(url, { maxRetriesPerRequest: null });
}

function createQueue(connection, options = {}) {
  return new Queue(QUEUE_NAME, { connection, ...options });
}

// Repeats every day at REMINDER_CRON (default 20:00) in APP_TIMEZONE.
// upsert means restarting the worker never creates a second schedule.
function scheduleDailyReminders(queue) {
  return queue.upsertJobScheduler(
    SCHEDULER_ID,
    { pattern: config.reminderCron, tz: config.timeZone },
    { name: 'daily-reminder', opts: { removeOnComplete: 50, removeOnFail: 100 } }
  );
}

// The job: log a reminder for every patient with fewer than 4 readings on the given date (default today).
async function processReminderJob(job) {
  const date = job.data?.date || todayInTimeZone(config.timeZone);
  return logDailyReminders(date);
}

function createWorker(connection, options = {}) {
  return new Worker(QUEUE_NAME, processReminderJob, { connection, ...options });
}

module.exports = {
  QUEUE_NAME,
  createConnection,
  createQueue,
  createWorker,
  scheduleDailyReminders,
  processReminderJob,
};
