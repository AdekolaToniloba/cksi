// lib/google-sheets.ts
//
// Shared Google Sheets writer for public form submissions (contact, newsletter).
// Setup instructions live in app/api/contact/route.ts.
import { google } from "googleapis";

const SHEETS_TIMEOUT_MS = 10_000;

export class SheetsNotConfiguredError extends Error {
  constructor() {
    super("Google Sheets destination is not configured");
    this.name = "SheetsNotConfiguredError";
  }
}

function getSheetsClient() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!clientEmail || !privateKey) throw new SheetsNotConfiguredError();

  const auth = new google.auth.GoogleAuth({
    credentials: { client_email: clientEmail, private_key: privateKey },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

/**
 * Appends one row as literal text. RAW means a submitted "=IMPORTXML(...)" is
 * stored as text and never evaluated as a formula.
 */
export async function appendSheetRow(
  spreadsheetId: string | undefined,
  range: string,
  values: string[]
): Promise<void> {
  if (!spreadsheetId) throw new SheetsNotConfiguredError();

  await getSheetsClient().spreadsheets.values.append(
    {
      spreadsheetId,
      range,
      valueInputOption: "RAW",
      requestBody: { values: [values] },
    },
    { timeout: SHEETS_TIMEOUT_MS }
  );
}
