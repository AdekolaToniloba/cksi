// components/forms/submission-key.ts
//
// One random key per form submission. A retry of the same submission (after a
// timeout or a lost response) sends the same key, so the server saves it once.
// The key is cleared after a successful submission so the next message is new.
export function newSubmissionKey(): string | undefined {
  if (typeof crypto === "undefined" || typeof crypto.randomUUID !== "function") return undefined;
  return crypto.randomUUID().replace(/-/g, "");
}
