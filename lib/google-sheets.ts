// lib/google-sheets.ts
//
// Shared Google Sheets writer for public form submissions (contact, newsletter).
// Setup instructions live in app/api/contact/route.ts.
import { auth as googleAuth, sheets, type sheets_v4 } from "@googleapis/sheets";

const SHEETS_TIMEOUT_MS = 10_000;

export class SheetsNotConfiguredError extends Error {
  constructor() {
    super("Google Sheets destination is not configured");
    this.name = "SheetsNotConfiguredError";
  }
}

// One client per set of credentials, reused across requests in a warm
// instance: GoogleAuth caches its access token, so later submissions skip the
// OAuth token exchange instead of repeating it on every form post.
let cachedClient: { key: string; client: sheets_v4.Sheets } | undefined;

function getSheetsClient(): sheets_v4.Sheets {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!clientEmail || !privateKey) throw new SheetsNotConfiguredError();

  const key = `${clientEmail}\n${privateKey}`;
  if (cachedClient?.key === key) return cachedClient.client;

  const auth = new googleAuth.GoogleAuth({
    credentials: { client_email: clientEmail, private_key: privateKey },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  const client = sheets({ version: "v4", auth });
  cachedClient = { key, client };
  return client;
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
