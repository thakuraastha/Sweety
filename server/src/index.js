const app = require('./app');
const config = require('./config');
const { createConnection } = require('./jobs/reminderQueue');
const { createNotificationQueue } = require('./jobs/notificationQueue');
const { setNotificationQueue } = require('./services/notificationService');

// With Redis, doctor alert emails go through a BullMQ queue (sent by the worker, with retries).
if (config.redisUrl) {
  setNotificationQueue(createNotificationQueue(createConnection(config.redisUrl)));
}

app.listen(config.port, () => {
  console.log(`Sweety API running on http://localhost:${config.port}`);
});
