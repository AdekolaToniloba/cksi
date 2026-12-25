// lib/enquiries/intake.ts
//
// Saves a contact or partnership enquiry to the staff inbox together with its
// two email jobs (acknowledgement and staff alert). The nested create is one
// database statement, so the enquiry and its jobs are saved together or not at
// all. Success is reported only after the write commits; sending happens later.
import "server-only";
import { randomBytes } from "node:crypto";
import { Prisma, type EnquirySource, type EnquiryTopic } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ContactSource, ContactTopic } from "@/lib/validations/contact";

export type ContactIntakeMode = "sheets" | "inbox";

/**
 * Deployment-managed cutover switch. Until CONTACT_INTAKE_MODE=inbox is set
 * (after the notification scheduler is verified), contact and partnership
 * messages keep going to Google Sheets exactly as before. There is no
 * double-writing and no import of historic Sheets rows.
 */
export function getContactIntakeMode(env: Record<string, string | undefined> = process.env): ContactIntakeMode {
  return env.CONTACT_INTAKE_MODE?.trim().toLowerCase() === "inbox" ? "inbox" : "sheets";
}

export const TOPIC_TO_ENUM: Record<ContactTopic, EnquiryTopic> = {
  testing: "TESTING",
  counselling: "COUNSELLING",
  "family-support": "FAMILY_SUPPORT",
  donations: "DONATIONS",
  volunteering: "VOLUNTEERING",
  partnerships: "PARTNERSHIPS",
  press: "PRESS",
  general: "GENERAL",
};

export const SOURCE_TO_ENUM: Record<ContactSource, EnquirySource> = {
  contact: "CONTACT_FORM",
  partnership: "PARTNERSHIP_FORM",
};

// Crockford base32 without I, L, O and U, so references are easy to read aloud.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function generateReference(): string {
  const bytes = randomBytes(8);
  return `CK-${Array.from(bytes, (byte) => ALPHABET[byte % 32]).join("")}`;
}

export type EnquiryInput = {
  source: ContactSource;
  topic: ContactTopic;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  message: string;
  submissionKey?: string;
};

export type IntakeResult = { status: "created" | "duplicate"; enquiryId: string; reference: string };

function isUniqueViolation(error: unknown, field: string): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") return false;
  const target = (error.meta as { target?: unknown } | undefined)?.target;
  return Array.isArray(target) ? target.includes(field) : typeof target === "string" && target.includes(field);
}

export async function saveEnquiry(input: EnquiryInput): Promise<IntakeResult> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const reference = generateReference();
    try {
      const enquiry = await prisma.enquiry.create({
        data: {
          reference,
          source: SOURCE_TO_ENUM[input.source],
          topic: TOPIC_TO_ENUM[input.topic],
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email.toLowerCase(),
          phone: input.phone || null,
          message: input.message,
          submissionKey: input.submissionKey ?? null,
          notifications: {
            create: [
              { kind: "ENQUIRY_ACKNOWLEDGEMENT", eventKey: `enquiry:${reference}:acknowledgement` },
              { kind: "ENQUIRY_STAFF_ALERT", eventKey: `enquiry:${reference}:staff-alert` },
            ],
          },
        },
        select: { id: true, reference: true },
      });
      return { status: "created", enquiryId: enquiry.id, reference: enquiry.reference };
    } catch (error) {
      if (input.submissionKey && isUniqueViolation(error, "submissionKey")) {
        // A retry of a submission that was already saved: same answer, no second record or email.
        const existing = await prisma.enquiry.findUnique({
          where: { submissionKey: input.submissionKey },
          select: { id: true, reference: true },
        });
        if (existing) return { status: "duplicate", enquiryId: existing.id, reference: existing.reference };
      }
      if (isUniqueViolation(error, "reference")) continue; // vanishingly rare; draw a new reference
      throw error;
    }
  }
  throw new Error("Could not allocate an enquiry reference");
}
