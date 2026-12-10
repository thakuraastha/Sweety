// Sends email with SMTP when SMTP_HOST is set; otherwise the email is only logged (status "logged").
const nodemailer = require('nodemailer');
const config = require('../config');

let transport;

function getTransport() {
  if (!transport) {
    transport = config.smtp.host
      ? nodemailer.createTransport({
          host: config.smtp.host,
          port: config.smtp.port,
          secure: config.smtp.secure,
          auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
        })
      : nodemailer.createTransport({ jsonTransport: true });
  }
  return transport;
}

async function sendMail({ to, subject, text, html }) {
  await getTransport().sendMail({ from: config.smtp.from, to, subject, text, html });
  const status = config.smtp.host ? 'sent' : 'logged';
  if (status === 'logged' && process.env.NODE_ENV !== 'test') {
    console.log(`[email] (SMTP not configured, not sent) to ${to}: ${subject}`);
  }
  return status;
}

module.exports = { sendMail };
