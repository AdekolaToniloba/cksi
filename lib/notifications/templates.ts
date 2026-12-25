// lib/notifications/templates.ts
//
// Fixed email templates for enquiry and volunteer notifications: plain text
// plus escaped HTML. Staff alerts are deliberately generic: they never carry
// the sender's name, message, topic, contact details or any health detail,
// only a reference and a link that requires sign-in.
import { escapeHtml } from "@/lib/receipts/render";

export type RenderedMail = { subject: string; text: string; html: string };

function html(paragraphs: string[]): string {
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px">${p}</p>`).join("");
  return `<!doctype html><html><body style="font-family:Arial,Helvetica,sans-serif;color:#1C1917;line-height:1.5;max-width:560px">${body}</body></html>`;
}

function link(url: string, label: string): string {
  return `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
}

export function enquiryAcknowledgement(input: { firstName: string; reference: string; replyTo: string | null }): RenderedMail {
  const name = input.firstName.trim() || "there";
  const reply = input.replyTo
    ? `If you need to add anything, reply to this email or write to ${input.replyTo}.`
    : "If you need to add anything, reply to this email.";
  return {
    subject: `We’ve received your message (ref ${input.reference})`,
    text: [
      `Hello ${name},`,
      "Thank you for contacting CKSI. We’ve received your message.",
      `Your reference is ${input.reference}. We usually reply within 2 business days.`,
      reply,
      "Couples and Kids Social Initiatives (CKSI)",
    ].join("\n\n"),
    html: html([
      `Hello ${escapeHtml(name)},`,
      "Thank you for contacting CKSI. We’ve received your message.",
      `Your reference is <strong>${escapeHtml(input.reference)}</strong>. We usually reply within 2 business days.`,
      escapeHtml(reply),
      "Couples and Kids Social Initiatives (CKSI)",
    ]),
  };
}

export function volunteerAcknowledgement(input: { name: string; replyTo: string | null }): RenderedMail {
  const name = input.name.trim().split(/\s+/)[0] || "there";
  const reply = input.replyTo ? `Questions? Reply to this email or write to ${input.replyTo}.` : "Questions? Reply to this email.";
  return {
    subject: "We’ve received your volunteer application",
    text: [
      `Hello ${name},`,
      "Thank you for offering to volunteer with CKSI. This email confirms that we have received your application.",
      "Our team reviews every application and will contact you about next steps. Receiving this email does not mean your application has been approved.",
      reply,
      "Couples and Kids Social Initiatives (CKSI)",
    ].join("\n\n"),
    html: html([
      `Hello ${escapeHtml(name)},`,
      "Thank you for offering to volunteer with CKSI. This email confirms that we have received your application.",
      "Our team reviews every application and will contact you about next steps. Receiving this email does not mean your application has been approved.",
      escapeHtml(reply),
      "Couples and Kids Social Initiatives (CKSI)",
    ]),
  };
}

export function enquiryStaffAlert(input: { reference: string; inboxUrl: string }): RenderedMail {
  return {
    subject: `New enquiry in the CKSI inbox (ref ${input.reference})`,
    text: [
      "A new enquiry is waiting in the CKSI admin inbox.",
      `Reference: ${input.reference}`,
      `Sign in to read it: ${input.inboxUrl}`,
      "This alert intentionally contains no message content.",
    ].join("\n\n"),
    html: html([
      "A new enquiry is waiting in the CKSI admin inbox.",
      `Reference: <strong>${escapeHtml(input.reference)}</strong>`,
      `Sign in to read it: ${link(input.inboxUrl, "Open the inbox")}`,
      "This alert intentionally contains no message content.",
    ]),
  };
}

export function volunteerStaffAlert(input: { volunteersUrl: string }): RenderedMail {
  return {
    subject: "New volunteer application",
    text: [
      "A new volunteer application is waiting for review.",
      `Sign in to review it: ${input.volunteersUrl}`,
      "This alert intentionally contains no applicant details.",
    ].join("\n\n"),
    html: html([
      "A new volunteer application is waiting for review.",
      `Sign in to review it: ${link(input.volunteersUrl, "Open Volunteers")}`,
      "This alert intentionally contains no applicant details.",
    ]),
  };
}

export function testAlert(input: { settingsUrl: string }): RenderedMail {
  return {
    subject: "CKSI admin test alert",
    text: ["This is a test alert sent from CKSI admin Settings.", `Settings: ${input.settingsUrl}`].join("\n\n"),
    html: html(["This is a test alert sent from CKSI admin Settings.", `Settings: ${link(input.settingsUrl, "Open Settings")}`]),
  };
}
