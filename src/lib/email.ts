import "server-only";

import { Resend } from "resend";

// `onboarding@resend.dev` only delivers to the Resend account owner; set EMAIL_FROM to a verified domain.
const DEFAULT_FROM = "DevStash <onboarding@resend.dev>";

let resend: Resend | undefined;

function getResend() {
  if (!resend) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error("RESEND_API_KEY is not set");
    }
    resend = new Resend(apiKey);
  }
  return resend;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendVerificationEmail(to: string, verifyUrl: string) {
  const url = escapeHtml(verifyUrl);
  const { error } = await getResend().emails.send({
    from: process.env.EMAIL_FROM || DEFAULT_FROM,
    to,
    subject: "Verify your email for DevStash",
    html: `
      <p>Welcome to DevStash!</p>
      <p>Confirm your email address to finish creating your account:</p>
      <p><a href="${url}">Verify email</a></p>
      <p>Or paste this link into your browser:<br />${url}</p>
      <p>The link expires in 24 hours. If you didn't create an account, you can ignore this email.</p>
    `,
    text: `Welcome to DevStash!\n\nConfirm your email address to finish creating your account:\n${verifyUrl}\n\nThe link expires in 24 hours. If you didn't create an account, you can ignore this email.`,
  });

  if (error) {
    throw new Error(`Resend failed to send the verification email: ${error.name}: ${error.message}`);
  }
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const url = escapeHtml(resetUrl);
  const { error } = await getResend().emails.send({
    from: process.env.EMAIL_FROM || DEFAULT_FROM,
    to,
    subject: "Reset your DevStash password",
    html: `
      <p>Someone asked to reset the password for your DevStash account.</p>
      <p><a href="${url}">Reset password</a></p>
      <p>Or paste this link into your browser:<br />${url}</p>
      <p>The link expires in 1 hour. If you didn't ask for this, you can ignore this email; your password won't change.</p>
    `,
    text: `Someone asked to reset the password for your DevStash account.\n\nReset it here:\n${resetUrl}\n\nThe link expires in 1 hour. If you didn't ask for this, you can ignore this email; your password won't change.`,
  });

  if (error) {
    throw new Error(`Resend failed to send the password reset email: ${error.name}: ${error.message}`);
  }
}
