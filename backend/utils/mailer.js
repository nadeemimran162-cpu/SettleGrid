const nodemailer = require('nodemailer');

const createTransporter = () => {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
};

const sendOtpEmail = async (toEmail, code) => {
  const recipient = String(toEmail || '').trim().toLowerCase();
  if (!recipient) {
    throw new Error('Recipient email is required');
  }

  const transporter = createTransporter();
  const from = (process.env.SMTP_FROM || process.env.SMTP_USER || '').trim();

  if (!transporter) {
    if (process.env.NODE_ENV === 'production') {
      console.warn(`[PROD OTP] SMTP not configured for ${recipient}`);
    } else {
      console.warn(`[DEV OTP] ${recipient}: ${code}`);
    }
    return;
  }

  await transporter.sendMail({
    from,
    to: recipient,
    subject: 'SettleGrid — Your 6-digit verification code',
    text: `Your SettleGrid verification code is ${code}. It expires in 10 minutes.`,
    html: `<p>Your <strong>SettleGrid</strong> verification code is <strong style="font-size:18px;letter-spacing:2px;">${code}</strong>. It expires in 10 minutes.</p>`,
  });
};

module.exports = { sendOtpEmail };