/*
 * GOOGLE SHEETS SETUP — run once manually
 *
 * 1. Go to console.cloud.google.com
 * 2. Create a new project or use existing
 * 3. Enable the Google Sheets API
 * 4. Go to IAM → Service Accounts → Create Service Account
 * 5. Name it "cksi-sheets-writer"
 * 6. Create and download the JSON key
 * 7. Copy client_email → GOOGLE_SERVICE_ACCOUNT_EMAIL in .env
 * 8. Copy private_key → GOOGLE_PRIVATE_KEY in .env
 *    (keep the \n characters as-is in the .env file)
 *
 * 9. Create a Google Sheet with two tabs:
 *    - "Contact" (for this route)
 *    - "Newsletter" (for the newsletter route)
 *
 * 10. Add header row to Contact tab:
 *     A1: Timestamp | B1: First Name | C1: Last Name |
 *     D1: Email | E1: Phone | F1: Subject | G1: Message | H1: Status
 *
 * 11. Share the sheet with the service account email
 *     (share as Editor)
 *
 * 12. Copy the Sheet ID from the URL → CONTACT_SHEET_ID in .env
 *
 * Required env vars:
 *   GOOGLE_SERVICE_ACCOUNT_EMAIL=
 *   GOOGLE_PRIVATE_KEY=
 *   CONTACT_SHEET_ID=
 */

/*
 * INBOX MODE (ADMIN_API_PLAN.md §5)
 *
 * With CONTACT_INTAKE_MODE=inbox, messages are saved to the PostgreSQL staff
 * inbox (Enquiry) with their acknowledgement and staff-alert jobs in the same
 * write, and Google Sheets is not written. Without it, the Sheets flow above is
 * used unchanged. Switch only after the notification scheduler is verified, and
 * record the cutover date (see SETUP.md). The response contract is the same in
 * both modes; inbox mode adds a `reference`.
 */

import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitHeaders, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/ip";
import { appendSheetRow, SheetsNotConfiguredError } from "@/lib/google-sheets";
import { CONTACT_SUBJECTS, CONTACT_TOPICS, contactSubmissionSchema } from "@/lib/validations/contact";
import { getContactIntakeMode, saveEnquiry } from "@/lib/enquiries/intake";
import { runAfterResponse } from "@/lib/jobs/schedule";
import { processNotifications } from "@/lib/notifications/worker";
import { logger } from "@/lib/monitoring/logger";

const SUCCESS_MESSAGE = "Thank you for reaching out. We will get back to you within 2 business days.";

export async function POST(request: NextRequest) {
  try {
    // Rate limiting — 3 submissions per minute per IP
    const ip = getClientIP(request);
    const limit = await checkRateLimit(RATE_LIMITS.contact, ip);
    if (!limit.success) {
      return NextResponse.json(
        { success: false, message: "Too many requests." },
        { status: 429, headers: rateLimitHeaders(limit) }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 }
      );
    }

    const parsed = contactSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message ?? "Please check the form and try again.",
        },
        { status: 400 }
      );
    }

    const { firstName, lastName, email, phone, subject, topic, topicProvided, source, submissionKey, message } = parsed.data;

    if (getContactIntakeMode() === "inbox") {
      const saved = await saveEnquiry({ source, topic, firstName, lastName, email, phone, message, submissionKey });
      logger.info("Enquiry accepted", { enquiryId: saved.enquiryId, status: saved.status, source, topic });
      if (saved.status === "created") {
        runAfterResponse("send-notifications", () => processNotifications({ limit: 4 }));
      }
      return NextResponse.json({ success: true, message: SUCCESS_MESSAGE, reference: saved.reference });
    }

    await appendSheetRow(process.env.CONTACT_SHEET_ID, "Contact!A:H", [
      new Date().toISOString(), // Column A: Timestamp
      firstName, // Column B: First Name
      lastName, // Column C: Last Name
      email, // Column D: Email
      phone || "", // Column E: Phone (optional)
      // Column F: the structured topic when the form sent one, else the legacy subject label
      topicProvided || !subject ? CONTACT_TOPICS[topic] : CONTACT_SUBJECTS[subject],
      message, // Column G: Message
      "New", // Column H: Status (for CKSI team to update)
    ]);

    return NextResponse.json({
      success: true,
      message: SUCCESS_MESSAGE,
    });
  } catch (error) {
    if (error instanceof SheetsNotConfiguredError) {
      console.error("[CONTACT API] Contact destination is not configured");
      return NextResponse.json(
        {
          success: false,
          message:
            "The contact form is temporarily unavailable. Please reach us using the details on this page.",
        },
        { status: 503 }
      );
    }

    // Never log the message or contact details.
    logger.error("Contact submission failed", { error: error instanceof Error ? error.name : "Unknown error" });
    return NextResponse.json(
      {
        success: false,
        message:
          "Something went wrong. Please try again or email us directly at info@cksi.org",
      },
      { status: 500 }
    );
  }
}
