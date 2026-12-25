import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";

import { verifyBachsSignature } from "@/lib/payments/bachs/webhook";
import { bachsEvent, signBachsPayload } from "@/tests/helpers/bachs";

const SECRET = "whsec_unit_test_secret";
const NOW = 1_790_000_000;
const body = JSON.stringify(bachsEvent("collection-succeeded"));

function v1(timestamp: number, secret = SECRET, payload = body) {
  return createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
}

describe("verifyBachsSignature (X-Bachs-Signature-V2)", () => {
  it("accepts a correctly signed delivery", () => {
    const header = signBachsPayload(body, SECRET, NOW);
    expect(verifyBachsSignature(body, header, SECRET, NOW)).toEqual({ valid: true, timestamp: NOW });
  });

  it("accepts any matching v1 during a secret rotation", () => {
    const header = `t=${NOW},v1=${v1(NOW, "whsec_old_secret")},v1=${v1(NOW)}`;
    expect(verifyBachsSignature(body, header, SECRET, NOW).valid).toBe(true);
  });

  it.each([
    ["no header", null, "missing"],
    ["an empty header", "", "missing"],
    ["no timestamp", `v1=${v1(NOW)}`, "malformed"],
    ["no signature", `t=${NOW}`, "malformed"],
    ["a non-hex signature", `t=${NOW},v1=${"z".repeat(64)}`, "malformed"],
    ["a truncated signature", `t=${NOW},v1=${v1(NOW).slice(0, 40)}`, "malformed"],
    ["a non-numeric timestamp", `t=abc,v1=${v1(NOW)}`, "malformed"],
    ["a stale timestamp", `t=${NOW - 301},v1=${v1(NOW - 301)}`, "stale"],
    ["a future timestamp", `t=${NOW + 301},v1=${v1(NOW + 301)}`, "stale"],
    ["another secret", `t=${NOW},v1=${v1(NOW, "whsec_attacker")}`, "mismatch"],
    ["a different timestamp than signed", `t=${NOW - 10},v1=${v1(NOW)}`, "mismatch"],
  ])("rejects %s", (_label, header, reason) => {
    expect(verifyBachsSignature(body, header, SECRET, NOW)).toEqual({ valid: false, reason });
  });

  it("rejects a body changed after signing, even by whitespace", () => {
    const header = signBachsPayload(body, SECRET, NOW);
    expect(verifyBachsSignature(`${body} `, header, SECRET, NOW)).toEqual({ valid: false, reason: "mismatch" });
  });
});
