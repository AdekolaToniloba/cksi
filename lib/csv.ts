// lib/csv.ts
//
// CSV encoding safe to open in Excel, Google Sheets and LibreOffice.
// - Quotes, commas and newlines stay inside one quoted cell.
// - Cells starting with = + - @ (or a tab/carriage return) are prefixed with an
//   apostrophe so spreadsheets show them as text instead of running a formula
//   (CSV/formula injection).

const FORMULA_TRIGGER = /^[=+\-@\t\r]/;

export type CsvValue = string | number | boolean | Date | null | undefined;

export function csvCell(value: CsvValue): string {
  if (value === null || value === undefined) return '""';

  let text = value instanceof Date ? value.toISOString() : String(value);

  // Numbers are data, not formulas; only neutralize text (e.g. "-1+cmd|...").
  if (typeof value === "string" && FORMULA_TRIGGER.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

export function csvRow(values: readonly CsvValue[]): string {
  return values.map(csvCell).join(",");
}

export function toCsv(rows: readonly (readonly CsvValue[])[]): string {
  // CRLF line endings, as RFC 4180 specifies and Excel expects.
  return rows.map(csvRow).join("\r\n");
}
