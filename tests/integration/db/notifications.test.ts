import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/prisma";
import { resetLocalRateLimits } from "@/lib/rate-limit";
import { POST as postContact } from "@/app/api/contact/route";
import { POST as postVolunteer } from "@/app/api/volunteer/route";
import { MAX_NOTIFICATION_ATTEMPTS, processNotifications } from "@/lib/notifications/worker";
import { selectAlertRecipient } from "@/lib/notifications/recipients";
import { retryFailedNotification, sendTestAlert } from "@/lib/admin/operations";
import { listEnquiries, setEnquiryStatus } from "@/lib/admin/inbox";
import type { MailMessage, MailTransport } from "@/lib/mail/transport";
import { createRouteRequest } from "@/tests/helpers/routes";

// Real PostgreSQL; mail goes to a fake transport only. Every address is @example.test.
const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);
const RUN = randomUUID().replace(/-/g, "").slice(0, 10);
const ACTOR = `actor_${RUN}`;
const email = (who: string) => `${who}_${RUN}@example.test`;
const key = () => randomUUID().replace(/-/g, "");

function fakeTransport(failWith?: Error) {
  const sent: MailMessage[] = [];
  const transport: MailTransport = {
    send: vi.fn(async (message: MailMessage) => {
      if (failWith) throw failWith;
      sent.push(message);
      return { messageId: `m_${sent.length}` };
    }),
  };
  return { transport, sent };
}

function smtpError() {
  return Object.assign(new Error("connect ECONNREFUSED 10.0.0.1:587 for staff@example.test"), { code: "ECONNECTION" });
}

async function submitContact(body: Record<string, unknown>) {
  resetLocalRateLimits();
  const response = await postContact(createRouteRequest("/api/contact", { method: "POST", json: body }));
  return { status: response.status, body: (await response.json()) as { success: boolean; message: string; reference?: string } };
}

const contactFixture = (overrides: Record<string, unknown> = {}) => ({
  firstName: "Ada",
  lastName: "Example",
  email: email("ada"),
  subject: "general",
  topic: "family-support",
  source: "contact",
  message: "My son needs support with school and clinic visits.",
  ...overrides,
});

const deliveriesFor = (reference: string) =>
  prisma.notificationDelivery.findMany({ where: { eventKey: { startsWith: `enquiry:${reference}:` } }, orderBy: { kind: "asc" } });

const mine = (sent: MailMessage[], eventKeyPrefix: string) => sent.filter((m) => m.headers?.["X-Entity-Ref-ID"]?.startsWith(eventKeyPrefix));

describe.skipIf(!hasTestDatabase)("enquiry intake and notification worker (real database)", { timeout: 60_000 }, () => {
  beforeAll(async () => {
    process.env.SITE_URL = "https://cksi.org";
    process.env.CONTACT_INTAKE_MODE = "inbox";
    // Earlier queued rows from other runs must not interfere with attempt counts.
    await prisma.notificationDelivery.updateMany({ where: { state: { in: ["PENDING", "SENDING"] } }, data: { state: "CANCELLED" } });
  });

  beforeEach(async () => {
    process.env.CKSI_NOTIFICATION_RECIPIENTS = "office:office@example.test,programmes:programmes@example.test";
    await prisma.notificationPreference.deleteMany({ where: { id: "default" } });
  });

  afterAll(async () => {
    delete process.env.CONTACT_INTAKE_MODE;
    delete process.env.CKSI_NOTIFICATION_RECIPIENTS;
    await prisma.enquiry.deleteMany({ where: { email: { endsWith: `_${RUN}@example.test` } } });
    await prisma.volunteer.deleteMany({ where: { email: { endsWith: `_${RUN}@example.test` } } });
    await prisma.notificationPreference.deleteMany({ where: { id: "default" } });
    await prisma.adminAuditEvent.deleteMany({ where: { actorId: ACTOR } });
    await prisma.$disconnect();
  });

  it("saves a contact enquiry with its two email jobs and keeps the response contract", async () => {
    const { status, body } = await submitContact(contactFixture({ submissionKey: key() }));
    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, message: "Thank you for reaching out. We will get back to you within 2 business days." });
    expect(body.reference).toMatch(/^CK-/);

    const enquiry = await prisma.enquiry.findUniqueOrThrow({ where: { reference: body.reference! } });
    expect(enquiry).toMatchObject({ source: "CONTACT_FORM", topic: "FAMILY_SUPPORT", status: "NEW", email: email("ada") });
    expect((await deliveriesFor(body.reference!)).map((d) => [d.kind, d.state])).toEqual([
      ["ENQUIRY_ACKNOWLEDGEMENT", "PENDING"],
      ["ENQUIRY_STAFF_ALERT", "PENDING"],
    ]);
  });

  it("treats a retried submission as the same message but accepts a fresh one", async () => {
    const submissionKey = key();
    const first = await submitContact(contactFixture({ submissionKey }));
    const retry = await submitContact(contactFixture({ submissionKey }));
    const fresh = await submitContact(contactFixture({ submissionKey: key() }));
    const noKey = await submitContact(contactFixture());

    expect(retry.body.reference).toBe(first.body.reference);
    expect(await prisma.enquiry.count({ where: { submissionKey } })).toBe(1);
    expect(await deliveriesFor(first.body.reference!)).toHaveLength(2);
    expect(fresh.body.reference).not.toBe(first.body.reference);
    expect(noKey.status).toBe(200);
  });

  it("records partnership and legacy subject-only payloads accurately", async () => {
    const partnership = await submitContact(contactFixture({ topic: "partnerships", source: "partnership", subject: "partnership" }));
    const legacy = await submitContact({ firstName: "Old", lastName: "Client", email: email("old"), subject: "volunteer", message: "Sent by an older page version." });
    expect(await prisma.enquiry.findUniqueOrThrow({ where: { reference: partnership.body.reference! } })).toMatchObject({
      source: "PARTNERSHIP_FORM",
      topic: "PARTNERSHIPS",
    });
    expect(await prisma.enquiry.findUniqueOrThrow({ where: { reference: legacy.body.reference! } })).toMatchObject({
      source: "CONTACT_FORM",
      topic: "VOLUNTEERING",
    });
  });

  it("rejects an invalid topic without saving anything", async () => {
    const before = await prisma.enquiry.count({ where: { email: email("bad") } });
    const { status } = await submitContact(contactFixture({ email: email("bad"), topic: "diagnosis" }));
    expect(status).toBe(400);
    expect(await prisma.enquiry.count({ where: { email: email("bad") } })).toBe(before);
  });

  it("saves an enquiry and its jobs together or not at all", async () => {
    const clash = `enquiry:clash_${RUN}:acknowledgement`;
    const holder = await prisma.enquiry.create({
      data: { reference: `CK-H${RUN}`, source: "CONTACT_FORM", topic: "GENERAL", firstName: "H", lastName: "H", email: email("holder"), message: "Holder row.", notifications: { create: [{ kind: "ENQUIRY_ACKNOWLEDGEMENT", eventKey: clash }] } },
    });
    await expect(
      prisma.enquiry.create({
        data: {
          reference: `CK-R${RUN}`,
          source: "CONTACT_FORM",
          topic: "GENERAL",
          firstName: "R",
          lastName: "R",
          email: email("rollback"),
          message: "Should roll back.",
          notifications: { create: [{ kind: "ENQUIRY_STAFF_ALERT", eventKey: `enquiry:r_${RUN}:staff-alert` }, { kind: "ENQUIRY_ACKNOWLEDGEMENT", eventKey: clash }] },
        },
      })
    ).rejects.toThrow();
    expect(await prisma.enquiry.findUnique({ where: { reference: `CK-R${RUN}` } })).toBeNull();
    expect(await prisma.notificationDelivery.findUnique({ where: { eventKey: `enquiry:r_${RUN}:staff-alert` } })).toBeNull();
    await prisma.enquiry.delete({ where: { id: holder.id } });
  });

  it("enforces exactly one source per delivery", async () => {
    await expect(prisma.notificationDelivery.create({ data: { kind: "ENQUIRY_STAFF_ALERT", eventKey: `orphan_${RUN}` } })).rejects.toThrow();
  });

  it("sends the acknowledgement to the sender and a generic alert to the selected approved mailbox", async () => {
    const { body } = await submitContact(contactFixture({ submissionKey: key() }));
    expect(await selectAlertRecipient("programmes", ACTOR)).toBe("updated");
    expect(await selectAlertRecipient("someone-else", ACTOR)).toBe("unknown_label");
    const { transport, sent } = fakeTransport();

    await processNotifications({ transport, limit: 100 });

    const messages = mine(sent, `enquiry:${body.reference}:`);
    expect(messages.map((m) => m.to).sort()).toEqual([email("ada"), "programmes@example.test"].sort());
    const alert = messages.find((m) => m.to === "programmes@example.test")!;
    expect(alert.text).not.toContain("school and clinic");
    expect(alert.text).not.toContain("Ada");
    expect((await deliveriesFor(body.reference!)).every((d) => d.state === "ACCEPTED" && d.acceptedAt)).toBe(true);
    expect(await prisma.adminAuditEvent.count({ where: { actorId: ACTOR, action: "settings.alert_recipient.changed" } })).toBe(1);
  });

  it("sends a test alert only to the selected approved mailbox and audits each send", async () => {
    expect(await selectAlertRecipient("programmes", ACTOR)).toBe("updated");
    const { transport, sent } = fakeTransport();
    expect(await sendTestAlert(ACTOR, transport)).toEqual({ ok: true });
    expect(sent.map((m) => m.to)).toEqual(["programmes@example.test"]);

    // No SMTP settings in tests: the default transport refuses, and nothing is sent.
    expect(await sendTestAlert(ACTOR)).toEqual({ ok: false, code: "MAIL_NOT_CONFIGURED" });

    process.env.CKSI_NOTIFICATION_RECIPIENTS = "";
    const unrouted = fakeTransport();
    expect(await sendTestAlert(ACTOR, unrouted.transport)).toEqual({ ok: false, code: "ROUTING_NOT_CONFIGURED" });
    expect(unrouted.sent).toHaveLength(0);

    const audits = await prisma.adminAuditEvent.findMany({ where: { actorId: ACTOR, action: "settings.test_alert.sent" } });
    expect(audits).toHaveLength(2);
    expect(audits.map((a) => a.details)).toEqual(expect.arrayContaining([
      { label: "programmes", ok: true },
      { label: "programmes", ok: false, code: "MAIL_NOT_CONFIGURED" },
    ]));
  });

  it("keeps a saved enquiry actionable through a mail outage, stops after five attempts and retries on request", async () => {
    const { body } = await submitContact(contactFixture({ submissionKey: key() }));
    const broken = fakeTransport(smtpError());
    let now = new Date();
    for (let attempt = 1; attempt <= MAX_NOTIFICATION_ATTEMPTS; attempt += 1) {
      await processNotifications({ transport: broken.transport, now, limit: 100 });
      now = new Date(now.getTime() + 61 * 60_000);
    }
    const failed = await deliveriesFor(body.reference!);
    expect(failed.map((d) => [d.state, d.attempts])).toEqual([
      ["FAILED", MAX_NOTIFICATION_ATTEMPTS],
      ["FAILED", MAX_NOTIFICATION_ATTEMPTS],
    ]);
    expect(failed[0].lastErrorCode).toBe("Error ECONNECTION");
    expect(failed[0].lastErrorCode).not.toContain("@");

    // Further runs leave a failed row alone.
    await processNotifications({ transport: broken.transport, now, limit: 100 });
    expect((await deliveriesFor(body.reference!))[0].attempts).toBe(MAX_NOTIFICATION_ATTEMPTS);

    // The message itself is still in the inbox and can be worked on.
    const open = await listEnquiries({ status: "open" }, 1);
    const enquiry = await prisma.enquiry.findUniqueOrThrow({ where: { reference: body.reference! } });
    expect(enquiry.status).toBe("NEW");
    expect(open.total).toBeGreaterThan(0);
    expect(await setEnquiryStatus(enquiry.id, "RESOLVED", ACTOR)).toBe("updated");
    expect((await prisma.enquiry.findUniqueOrThrow({ where: { id: enquiry.id } })).resolvedAt).not.toBeNull();
    expect(await setEnquiryStatus(enquiry.id, "IN_PROGRESS", ACTOR)).toBe("updated");
    expect((await prisma.enquiry.findUniqueOrThrow({ where: { id: enquiry.id } })).resolvedAt).toBeNull();

    // An audited retry gives each failed email a fresh budget.
    for (const delivery of failed) expect(await retryFailedNotification(delivery.id, ACTOR)).toBe("requeued");
    expect(await retryFailedNotification(failed[0].id, ACTOR)).toBe("not_failed");
    const healthy = fakeTransport();
    await processNotifications({ transport: healthy.transport, limit: 100 });
    expect(mine(healthy.sent, `enquiry:${body.reference}:`)).toHaveLength(2);
    expect(await prisma.adminAuditEvent.count({ where: { actorId: ACTOR, action: "notification.retried" } })).toBe(2);
    expect(await prisma.adminAuditEvent.count({ where: { actorId: ACTOR, action: "enquiry.status.changed", targetId: enquiry.id } })).toBe(2);
  });

  it("reports lost mail credentials and missing routing as retryable failures", async () => {
    const { body } = await submitContact(contactFixture({ submissionKey: key() }));
    delete process.env.CKSI_NOTIFICATION_RECIPIENTS;

    // No transport passed and no EMAIL_* variables in tests: credentials are "lost".
    await processNotifications({ limit: 100 });
    let rows = await deliveriesFor(body.reference!);
    expect(rows.map((d) => [d.state, d.lastErrorCode])).toEqual([
      ["PENDING", "MAIL_NOT_CONFIGURED"],
      ["PENDING", "MAIL_NOT_CONFIGURED"],
    ]);

    const { transport, sent } = fakeTransport();
    await processNotifications({ transport, now: new Date(Date.now() + 2 * 60_000), limit: 100 });
    rows = await deliveriesFor(body.reference!);
    expect(rows.find((d) => d.kind === "ENQUIRY_ACKNOWLEDGEMENT")?.state).toBe("ACCEPTED");
    expect(rows.find((d) => d.kind === "ENQUIRY_STAFF_ALERT")).toMatchObject({ state: "PENDING", lastErrorCode: "ROUTING_NOT_CONFIGURED" });
    expect(mine(sent, `enquiry:${body.reference}:`).map((m) => m.to)).toEqual([email("ada")]);
  });

  it("sends each email once when two workers run at the same time", async () => {
    const references = [];
    for (let i = 0; i < 3; i += 1) references.push((await submitContact(contactFixture({ submissionKey: key() }))).body.reference!);
    const { transport, sent } = fakeTransport();

    await Promise.all([processNotifications({ transport, limit: 100 }), processNotifications({ transport, limit: 100 })]);

    for (const reference of references) {
      const copies = mine(sent, `enquiry:${reference}:`);
      expect(copies).toHaveLength(2);
      expect(new Set(copies.map((m) => m.headers?.["X-Entity-Ref-ID"])).size).toBe(2);
    }
  });

  it("recovers an expired claim left by a crashed worker", async () => {
    const { body } = await submitContact(contactFixture({ submissionKey: key() }));
    await prisma.notificationDelivery.updateMany({
      where: { eventKey: { startsWith: `enquiry:${body.reference}:` } },
      data: { state: "SENDING", attempts: 1, claimExpiresAt: new Date(Date.now() - 60_000) },
    });
    const { transport, sent } = fakeTransport();

    const summary = await processNotifications({ transport, limit: 100 });

    expect(summary.recovered).toBeGreaterThanOrEqual(2);
    expect(mine(sent, `enquiry:${body.reference}:`)).toHaveLength(2);
    expect((await deliveriesFor(body.reference!)).map((d) => [d.state, d.attempts])).toEqual([
      ["ACCEPTED", 2],
      ["ACCEPTED", 2],
    ]);
  });

  it("queues volunteer emails only for a newly accepted application and cancels them if it is deleted", async () => {
    const application = {
      name: "Vee Volunteer",
      email: email("vee"),
      phone: "+2348000000000",
      state: "Lagos",
      country: "Nigeria",
      capacity: "TEACHING",
      additionalHelp: "Weekends and school holidays",
      receiveUpdates: false,
    };
    resetLocalRateLimits();
    const created = await postVolunteer(createRouteRequest("/api/volunteer", { method: "POST", json: application }));
    expect(created.status).toBe(201);
    resetLocalRateLimits();
    const duplicate = await postVolunteer(createRouteRequest("/api/volunteer", { method: "POST", json: application }));
    expect(duplicate.status).toBe(409);

    const volunteer = await prisma.volunteer.findFirstOrThrow({ where: { email: email("vee") } });
    expect((await prisma.notificationDelivery.findMany({ where: { volunteerId: volunteer.id } })).map((d) => d.kind).sort()).toEqual([
      "VOLUNTEER_ACKNOWLEDGEMENT",
      "VOLUNTEER_STAFF_ALERT",
    ]);

    const { transport, sent } = fakeTransport();
    await processNotifications({ transport, limit: 100 });
    const messages = mine(sent, `volunteer:${volunteer.id}:`);
    expect(messages.map((m) => m.to).sort()).toEqual([email("vee"), "office@example.test"].sort());

    await prisma.volunteer.delete({ where: { id: volunteer.id } });
    expect(await prisma.notificationDelivery.count({ where: { volunteerId: volunteer.id } })).toBe(0);
  });
});
