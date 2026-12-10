// BullMQ queue for doctor alert emails (sent by the worker, with retries).
const { Queue, Worker } = require('bullmq');
const { sendAlertEmail } = require('../services/notificationService');

const NOTIFICATION_QUEUE = 'alert-notifications';

function createNotificationQueue(connection, options = {}) {
  return new Queue(NOTIFICATION_QUEUE, { connection, ...options });
}

function createNotificationWorker(connection, options = {}) {
  return new Worker(NOTIFICATION_QUEUE, (job) => sendAlertEmail(job.data), { connection, ...options });
}

module.exports = { NOTIFICATION_QUEUE, createNotificationQueue, createNotificationWorker };
