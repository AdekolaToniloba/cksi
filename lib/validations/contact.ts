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
    .string({ required_error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(80, `${label} must be 80 characters or fewer`);

export const contactSubmissionSchema = z.object({
  firstName: personName("First name"),
  lastName: personName("Last name"),
  email: z
    .string({ required_error: "Email is required" })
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
  subject: z.enum(Object.keys(CONTACT_SUBJECTS) as [ContactSubject, ...ContactSubject[]], {
    errorMap: () => ({ message: "Please choose a subject" }),
  }),
  message: z
    .string({ required_error: "Message is required" })
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(5000, "Message must be 5,000 characters or fewer."),
});

export type ContactSubmission = z.infer<typeof contactSubmissionSchema>;

export const NEWSLETTER_SOURCES = ["footer", "volunteer-form", "donate-form"] as const;

export const newsletterSubscriptionSchema = z.object({
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .max(254, "Email is too long")
    .email("Please enter a valid email address."),
  // Unknown sources are recorded as "unknown" rather than rejected.
  source: z
    .unknown()
    .transform((value) =>
      (NEWSLETTER_SOURCES as readonly unknown[]).includes(value)
        ? (value as (typeof NEWSLETTER_SOURCES)[number])
        : value === undefined
          ? "footer"
          : "unknown"
    ),
});
