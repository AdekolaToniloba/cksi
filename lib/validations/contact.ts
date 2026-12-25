// lib/validations/contact.ts
import { z } from "zod";

export const CONTACT_SUBJECTS = {
  general: "General Inquiry",
  volunteer: "Volunteer Opportunities",
  partnership: "Partnership",
  donation: "Donation Inquiry",
} as const;

export type ContactSubject = keyof typeof CONTACT_SUBJECTS;

const personName = (label: string) =>
  z
    .string({ error: (issue) => (issue.input === undefined ? `${label} is required` : undefined) })
    .trim()
    .min(1, `${label} is required`)
    .max(80, `${label} must be 80 characters or fewer`);

/**
 * Structured topics (ADMIN_API_PLAN.md §5). Forms send one of these as `topic`
 * so staff never have to parse the message text. No health questions are asked.
 */
export const CONTACT_TOPICS = {
  testing: "Genotype testing",
  counselling: "Counselling",
  "family-support": "Family support",
  donations: "Donations",
  volunteering: "Volunteering",
  partnerships: "Partnerships",
  press: "Press",
  general: "General enquiry",
} as const;

export type ContactTopic = keyof typeof CONTACT_TOPICS;

/** Topic implied by an old `subject`-only payload. */
export const SUBJECT_TOPICS: Record<ContactSubject, ContactTopic> = {
  general: "general",
  volunteer: "volunteering",
  partnership: "partnerships",
  donation: "donations",
};

export const CONTACT_SOURCES = ["contact", "partnership"] as const;
export type ContactSource = (typeof CONTACT_SOURCES)[number];

const contactFields = z.object({
  firstName: personName("First name"),
  lastName: personName("Last name"),
  email: z
    .string({ error: (issue) => (issue.input === undefined ? "Email is required" : undefined) })
    .trim()
    .max(254, "Email is too long")
    .email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long")
    .regex(/^[\d\s+()-]*$/, "Please enter a valid phone number")
    .optional()
    .or(z.literal("")),
  // Older clients send only `subject`; newer ones send `topic` (and `subject` for compatibility).
  subject: z
    .enum(Object.keys(CONTACT_SUBJECTS) as [ContactSubject, ...ContactSubject[]], { error: "Please choose a subject" })
    .optional(),
  topic: z
    .enum(Object.keys(CONTACT_TOPICS) as [ContactTopic, ...ContactTopic[]], { error: "Please choose a topic" })
    .optional(),
  source: z.enum(CONTACT_SOURCES, { error: "Unknown form" }).optional(),
  /** One key per form submission, reused when the same submission is retried. */
  submissionKey: z
    .string()
    .regex(/^[A-Za-z0-9_-]{16,64}$/, "Invalid submission key")
    .optional(),
  message: z
    .string({ error: (issue) => (issue.input === undefined ? "Message is required" : undefined) })
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(5000, "Message must be 5,000 characters or fewer."),
});

export const contactSubmissionSchema = contactFields
  .refine((value) => value.subject !== undefined || value.topic !== undefined, {
    message: "Please choose a subject",
    path: ["subject"],
  })
  .transform((value) => {
    const topic: ContactTopic = value.topic ?? SUBJECT_TOPICS[value.subject ?? "general"];
    // Old payloads cannot say which form sent them; the topic still records partnerships.
    const source: ContactSource = value.source ?? "contact";
    return { ...value, topic, source, topicProvided: value.topic !== undefined };
  });

export type ContactSubmission = z.infer<typeof contactSubmissionSchema>;

// "footer" is kept for subscriptions recorded before the form moved to /directory.
export const NEWSLETTER_SOURCES = ["directory", "footer", "volunteer-form", "donate-form"] as const;

export const newsletterSubscriptionSchema = z.object({
  email: z
    .string({ error: (issue) => (issue.input === undefined ? "Email is required" : undefined) })
    .trim()
    .max(254, "Email is too long")
    .email("Please enter a valid email address."),
  // Unknown sources are recorded as "unknown" rather than rejected. `.optional()`
  // keeps a missing key valid: zod 4 treats a bare unknown-then-transform as required.
  source: z
    .unknown()
    .optional()
    .transform((value) =>
      (NEWSLETTER_SOURCES as readonly unknown[]).includes(value)
        ? (value as (typeof NEWSLETTER_SOURCES)[number])
        : value === undefined
          ? "footer"
          : "unknown"
    ),
});
