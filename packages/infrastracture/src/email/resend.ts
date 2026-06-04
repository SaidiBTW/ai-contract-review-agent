

import { Resend } from 'resend';

let resend: Resend | null = null;

function getResend() {
  if (!resend) {
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      console.warn("RESEND_API_KEY is not set. Email functionality will be disabled.");
      return null;
    }
    resend = new Resend(key);
  }
  return resend;
}

async function sendEmail(to: string, subject: string, html: string) {
  const client = getResend();
  if (!client) {
    console.error("Cannot send email: Resend client not initialized.");
    return;
  }
  
  await client.emails.send({
    from: 'onboarding@resend.dev',
    to,
    subject,
    html
  });
}

export { sendEmail };
