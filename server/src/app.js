const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./config');
const reportCache = require('./cache/reportCache');
const authRoutes = require('./routes/auth');
const readingRoutes = require('./routes/readings');
const reportRoutes = require('./routes/reports');
const doctorRoutes = require('./routes/doctors');
const patientRoutes = require('./routes/patients');
const reminderRoutes = require('./routes/reminders');
const alertRoutes = require('./routes/alerts');
const assistantRoutes = require('./routes/assistant');
const insightRoutes = require('./routes/insights');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: config.clientOrigin }));
app.use(express.json());

app.get('/api/health', (req, res) =>
  res.json({ status: 'ok', reportCache: reportCache.isEnabled() ? 'redis' : 'off' })
);
app.use('/api/auth', authRoutes);
app.use('/api/readings', readingRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/insights', insightRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
