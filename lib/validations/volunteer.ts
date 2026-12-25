// lib/validations/volunteer.ts
//
// Written with zod/mini: the volunteer form validates in the browser, and the
// mini build tree-shakes, so the page doesn't ship the whole of zod.
import * as z from "zod/mini";
import { VolunteerCapacity } from "@/types/volunteer";

export const volunteerFormSchema = z.object({
  name: z.pipe(
    z.pipe(
      z.string().check(z.trim()),
      z.transform((value: string) => value.normalize("NFC"))
    ),
    z.string().check(
      z.minLength(2, "Name must be at least 2 characters"),
      z.maxLength(100, "Name must be less than 100 characters"),
      // Any script's letters and combining marks (e.g. Adébáyọ̀, Ọlọ́run),
      // spaces, apostrophes, hyphens and full stops.
      z.regex(
        /^\p{L}[\p{L}\p{M}\s'’.-]*$/u,
        "Name can only contain letters, spaces, hyphens, and apostrophes"
      )
    )
  ),

  email: z.string().check(z.email("Please enter a valid email address"), z.toLowerCase()),

  phone: z.string().check(
    z.minLength(10, "Phone number must be at least 10 digits"),
    z.maxLength(20, "Phone number must be less than 20 digits"),
    z.regex(/^[\d\s+()-]+$/, "Please enter a valid phone number")
  ),

  state: z.string().check(
    z.minLength(2, "State is required"),
    z.maxLength(100, "State name is too long")
  ),

  country: z.string().check(
    z.minLength(2, "Country is required"),
    z.maxLength(100, "Country name is too long")
  ),

  capacity: z.enum(VolunteerCapacity, {
    error: "Please select a valid volunteer capacity",
  }),

  additionalHelp: z.string().check(
    z.minLength(
      10,
      "Please provide at least 10 characters describing how you can help"
    ),
    z.maxLength(1000, "Description must be less than 1000 characters")
  ),

  receiveUpdates: z._default(z.boolean(), false),
});

export type VolunteerFormInput = z.infer<typeof volunteerFormSchema>;
