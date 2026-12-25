import { describe, expect, it } from "vitest";

import { volunteerFormSchema } from "@/lib/validations/volunteer";

const base = {
  email: "ada@example.test",
  phone: "+234 801 234 5678",
  state: "Lagos",
  country: "Nigeria",
  capacity: "TEACHING",
  additionalHelp: "I can teach reading on weekends.",
  receiveUpdates: false,
};

describe("volunteer name validation", () => {
  it.each([
    "Adébáyọ̀ Ọlọ́run",
    "Chiamaka O'Neil",
    "Jean-Luc Picard",
    "Ngozi Adichie-Okafor",
    "Zoë Ñúñez",
    "Dr. Ifeoma Chukwu",
    "Aisha Mu’azu",
  ])("accepts %s", (name) => {
    const result = volunteerFormSchema.safeParse({ ...base, name });
    expect(result.success).toBe(true);
  });

  it("stores names trimmed and NFC-normalized", () => {
    const decomposed = "Adébáyọ̀";
    const result = volunteerFormSchema.parse({ ...base, name: `  ${decomposed}  ` });

    expect(result.name).toBe(decomposed.normalize("NFC"));
  });

  it.each(["<script>", "Ada123", "- Ada", "A", "Ada; DROP TABLE"])("rejects %s", (name) => {
    expect(volunteerFormSchema.safeParse({ ...base, name }).success).toBe(false);
  });
});
