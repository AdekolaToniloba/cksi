// lib/mail/transport.ts
//
// Server-only SMTP transport (Brevo in production; any SMTP relay works).
// Configured from EMAIL_SERVER_HOST/PORT/USER/PASSWORD and EMAIL_FROM.
import "server-only";
import nodemailer from "nodemailer";

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
};

export interface MailTransport {
  send(message: MailMessage): Promise<{ messageId: string | null }>;
}

export class MailConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MailConfigError";
  }
}

type EnvSource = Record<string, string | undefined>;

export function getMailTransport(env: EnvSource = process.env): MailTransport {
  const host = env.EMAIL_SERVER_HOST?.trim();
  const port = Number(env.EMAIL_SERVER_PORT?.trim() || "587");
  const user = env.EMAIL_SERVER_USER?.trim();
  const pass = env.EMAIL_SERVER_PASSWORD?.trim();
  const from = env.EMAIL_FROM?.trim();
  const replyTo = env.EMAIL_REPLY_TO?.trim() || undefined;

  if (!host || !user || !pass || !from) {
    throw new MailConfigError("EMAIL_SERVER_HOST, EMAIL_SERVER_USER, EMAIL_SERVER_PASSWORD and EMAIL_FROM are required");
  }
  if (!Number.isInteger(port) || port <= 0) {
    throw new MailConfigError("EMAIL_SERVER_PORT must be a port number");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    // Port 587 must upgrade to TLS; never send credentials in clear text.
    requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

  return {
    async send(message) {
      const info = await transporter.sendMail({
        from,
        replyTo,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
        headers: message.headers,
      });
      return { messageId: typeof info.messageId === "string" ? info.messageId : null };
    },
  };
}
