// lib/validations/donation.ts
import { z } from "zod";
import {
  CURRENCY_RULES,
  formatMinor,
  parseMajorToMinor,
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
} from "@/lib/money";

const personName = z
  .string()
  .trim()
  .transform((value) => value.normalize("NFC"))
  .pipe(
    z
      .string()
      .max(120, "Name must be 120 characters or fewer")
      .regex(/^[\p{L}\p{M}\s'’.-]*$/u, "Name can only contain letters, spaces, hyphens and apostrophes")
  );

const email = z
  .string({ error: (issue) => (issue.input === undefined ? "Email is required" : undefined) })
  .trim()
  .max(254, "Email is too long")
  .email("Please enter a valid email address.");

const optionalPhone = z
  .string()
  .trim()
  .max(30, "Phone number is too long")
  .regex(/^[\d\s+()-]*$/, "Please enter a valid phone number")
  .optional()
  .transform((value) => value || null);

const amountFields = {
  amount: z.string({ error: (issue) => (issue.input === undefined ? "Amount is required" : undefined) }).max(20),
  currency: z.enum(SUPPORTED_CURRENCIES),
};

/** Converts the major-unit amount to minor units and enforces the currency's limits. */
function toMinorAmount<T extends { amount: string; currency: SupportedCurrency }>(
  value: T,
  ctx: z.RefinementCtx
): (T & { amountMinor: bigint }) | typeof z.NEVER {
  const amountMinor = parseMajorToMinor(value.amount);
  const rules = CURRENCY_RULES[value.currency];
  if (amountMinor === null) {
    ctx.addIssue({ code: "custom", path: ["amount"], message: "Enter an amount like 5000 or 5000.50" });
    return z.NEVER;
  }
  if (amountMinor < rules.minMinor || amountMinor > rules.maxMinor) {
    ctx.addIssue({
      code: "custom",
      path: ["amount"],
      message: `Amount must be between ${formatMinor(rules.minMinor, value.currency)} and ${formatMinor(rules.maxMinor, value.currency)}`,
    });
    return z.NEVER;
  }
  return { ...value, amountMinor };
}

export const cardCheckoutSchema = z
  .object({
    ...amountFields,
    donorName: personName.optional().transform((value) => value || null),
    donorEmail: email,
    donorPhone: optionalPhone,
    isAnonymous: z.boolean().default(false),
    receiptRequested: z.boolean().default(true),
  })
  .transform(toMinorAmount);

export const statusLookupSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, "Invalid status token"),
});

const MAX_NOTIFICATION_AGE_DAYS = 90;

export const transferNotificationSchema = z
  .object({
    ...amountFields,
    senderName: personName.pipe(z.string().min(2, "Enter the name on the sending account")),
    email,
    transferDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date format YYYY-MM-DD")
      .refine((value) => {
        const date = new Date(`${value}T00:00:00Z`);
        if (Number.isNaN(date.getTime())) return false;
        const ageDays = (Date.now() - date.getTime()) / 86_400_000;
        return ageDays >= -1 && ageDays <= MAX_NOTIFICATION_AGE_DAYS;
      }, `Enter a transfer date within the last ${MAX_NOTIFICATION_AGE_DAYS} days`),
  })
  .refine((value) => value.currency === "NGN", {
    path: ["currency"],
    message: "Bank transfers to CKSI's account are in naira (NGN) only",
  })
  .transform(toMinorAmount);

export const transferConfirmationSchema = z
  .object({
    ...amountFields,
    // Normalized so "ft123 " and "FT123" cannot be recorded as two transfers.
    bankTransactionRef: z
      .string({ error: (issue) => (issue.input === undefined ? "Bank transaction reference is required" : undefined) })
      .trim()
      .min(3, "Enter the transaction reference from the bank statement")
      .max(100)
      .transform((value) => value.replace(/\s+/g, " ").toUpperCase()),
    receivedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date format YYYY-MM-DD")
      .refine((value) => {
        const date = new Date(`${value}T00:00:00Z`);
        return !Number.isNaN(date.getTime()) && date.getTime() <= Date.now() + 86_400_000;
      }, "Enter the date the money arrived"),
    notificationId: z.string().min(1).max(50).optional(),
    donorName: personName.optional().transform((value) => value || null),
    donorEmail: email.optional(),
    receiptRequested: z.boolean().default(false),
    note: z.string().trim().max(500).optional(),
  })
  .refine((value) => value.currency === "NGN", {
    path: ["currency"],
    message: "Direct transfers to CKSI's UBA account are in naira (NGN) only",
  })
  .transform(toMinorAmount);

export const transferRejectionSchema = z.object({
  note: z.string().trim().min(3, "Say why the notice is being rejected").max(500),
});
