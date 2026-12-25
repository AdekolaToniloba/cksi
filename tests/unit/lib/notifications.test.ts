import { describe, expect, it } from "vitest";

import { contactSubmissionSchema, newsletterSubscriptionSchema } from "@/lib/validations/contact";
import { parseRecipientConfig } from "@/lib/notifications/recipients";
import { enquiryAcknowledgement, enquiryStaffAlert, volunteerAcknowledgement, volunteerStaffAlert } from "@/lib/notifications/templates";
import { generateReference, getContactIntakeMode } from "@/lib/enquiries/intake";
import { notificationRetryDelayMs } from "@/lib/notifications/worker";

const base = { firstName: "Ada", lastName: "Example", email: "ada@example.test", message: "Hello there, I have a question." };

describe("contact submission contract", () => {
  it("accepts an old subject-only payload and derives the topic", () => {
    const parsed = contactSubmissionSchema.parse({ ...base, subject: "donation" });
    expect(parsed).toMatchObject({ topic: "donations", source: "contact", topicProvided: false });
  });

  it("accepts a structured topic and source with a submission key", () => {
    const parsed = contactSubmissionSchema.parse({
      ...base,
      subject: "general",
      topic: "family-support",
      source: "contact",
      submissionKey: "0123456789abcdef0123456789abcdef",
    });
    expect(parsed).toMatchObject({ topic: "family-support", source: "contact", topicProvided: true });
  });

  it("attributes the partnership form", () => {
    expect(contactSubmissionSchema.parse({ ...base, topic: "partnerships", source: "partnership" })).toMatchObject({ source: "partnership" });
  });

  it.each([
    [{ topic: "medical-history" }, "Please choose a topic"],
    [{}, "Please choose a subject"],
    [{ topic: "general", source: "newsletter" }, "Unknown form"],
    [{ topic: "general", submissionKey: "short" }, "Invalid submission key"],
    [{ topic: "general", submissionKey: "has spaces and is long enough" }, "Invalid submission key"],
  ])("rejects %o", (override, message) => {
    const result = contactSubmissionSchema.safeParse({ ...base, ...override });
    expect(result.success).toBe(false);
    expect(result.error?.errors[0]?.message).toBe(message);
  });

  it("records the directory newsletter form and keeps old sources", () => {
    expect(newsletterSubscriptionSchema.parse({ email: "a@example.test", source: "directory" }).source).toBe("directory");
    expect(newsletterSubscriptionSchema.parse({ email: "a@example.test", source: "footer" }).source).toBe("footer");
    expect(newsletterSubscriptionSchema.parse({ email: "a@example.test", source: "elsewhere" }).source).toBe("unknown");
  });
});

describe("staff alert routing configuration", () => {
  it("parses labelled addresses; the first is primary", () => {
    const config = parseRecipientConfig(" office:office@example.test , Programmes:programmes@example.test ");
    expect(config.recipients).toEqual([
      { label: "office", address: "office@example.test" },
      { label: "programmes", address: "programmes@example.test" },
    ]);
    expect(config.primary?.label).toBe("office");
    expect(config.problems).toEqual([]);
  });

  it("ignores invalid entries without echoing addresses", () => {
    const config = parseRecipientConfig("office:not-an-email,:x@example.test,ok:ok@example.test,ok:other@example.test");
    expect(config.recipients).toEqual([{ label: "ok", address: "ok@example.test" }]);
    expect(config.problems).toEqual([
      "Entry 1 (office) has no valid address",
      "Entry 2 has no valid label",
      'Label "ok" appears more than once',
    ]);
    expect(config.problems.join(" ")).not.toContain("@");
  });

  it("reports missing routing", () => {
    expect(parseRecipientConfig(undefined)).toEqual({ recipients: [], primary: null, problems: [] });
  });
});

describe("notification templates", () => {
  it("escapes the sender's name in HTML", () => {
    const mail = enquiryAcknowledgement({ firstName: "<script>x</script>", reference: "CK-ABC", replyTo: "hello@example.test" });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.text).toContain("Thank you for contacting CKSI. We’ve received your message.");
    expect(mail.text).toContain("CK-ABC");
    expect(mail.text).toContain("hello@example.test");
  });

  it("keeps staff alerts free of names, messages and topics", () => {
    const alert = enquiryStaffAlert({ reference: "CK-ABC", inboxUrl: "https://cksi.org/admin/inbox/e1" });
    expect(alert.subject + alert.text).not.toMatch(/Ada|counsel|testing|family/i);
    expect(alert.html).not.toMatch(/Ada|counsel|genotype/i);
    expect(alert.text).toContain("https://cksi.org/admin/inbox/e1");
    expect(volunteerStaffAlert({ volunteersUrl: "https://cksi.org/admin/volunteers" }).text).toContain("no applicant details");
  });

  it("does not promise volunteer approval", () => {
    expect(volunteerAcknowledgement({ name: "Ada Example", replyTo: null }).text).toContain("does not mean your application has been approved");
  });
});

describe("intake", () => {
  it("stays on Google Sheets unless inbox mode is set explicitly", () => {
    expect(getContactIntakeMode({})).toBe("sheets");
    expect(getContactIntakeMode({ CONTACT_INTAKE_MODE: "Inbox" })).toBe("inbox");
    expect(getContactIntakeMode({ CONTACT_INTAKE_MODE: "both" })).toBe("sheets");
  });

  it("generates readable references", () => {
    expect(generateReference()).toMatch(/^CK-[0-9A-HJKMNP-TV-Z]{8}$/);
  });

  it("backs off 1, 5, 15 and 60 minutes", () => {
    expect([1, 2, 3, 4, 5].map((n) => notificationRetryDelayMs(n) / 60_000)).toEqual([1, 5, 15, 60, 60]);
  });
});
