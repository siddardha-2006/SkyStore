import nodemailer from 'nodemailer';

let transporter = null;

export const getMailer = () => {
  if (transporter) return transporter;
  if (
    !process.env.SMTP_HOST ||
    !process.env.SMTP_USER ||
    !process.env.SMTP_PASS ||
    process.env.SMTP_USER.includes('your_email')
  ) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const mailer = getMailer();
  if (!mailer) {
    // Graceful no-op in unconfigured local dev environments
    return { skipped: true };
  }

  return mailer.sendMail({
    from: process.env.EMAIL_FROM || 'SKY STORE <no-reply@skystore.com>',
    to,
    subject,
    text,
    html,
  });
};
