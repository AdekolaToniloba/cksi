"use client";

import "@/components/forms/cksi-forms.css";
import { useEffect, useRef, useState } from "react";
import { volunteerFormSchema, type VolunteerFormInput } from "@/lib/validations/volunteer";
import type { VolunteerApiResponse } from "@/types/volunteer";

type Capacity = VolunteerFormInput["capacity"];

// The design's four roles, stored as VolunteerCapacity values.
const ROLES: { value: Capacity; label: string; choice: string }[] = [
  { value: "EVENT_PLANNING" as Capacity, label: "Event support", choice: "welcome" },
  { value: "COMMUNITY_OUTREACH" as Capacity, label: "Community education", choice: "education" },
  { value: "TECHNOLOGY" as Capacity, label: "Creative & digital", choice: "digital" },
  { value: "HEALTHCARE" as Capacity, label: "Clinical support", choice: "clinical" },
];

const capacityForChoice = (choice: string | undefined) => ROLES.find((role) => role.choice === choice)?.value;

type VolunteerFields = Omit<VolunteerFormInput, "capacity"> & { capacity: Capacity | "" };

const EMPTY_FIELDS: VolunteerFields = {
  name: "",
  email: "",
  phone: "",
  state: "",
  country: "",
  capacity: "",
  additionalHelp: "",
  receiveUpdates: false,
};

// Fields on the first screen; phone and the updates opt-in follow on a short second step.
const STEP_ONE_FIELDS: readonly string[] = ["capacity", "name", "email", "state", "country", "additionalHelp"];

export function VolunteerForm() {
  const [fields, setFields] = useState<VolunteerFields>(EMPTY_FIELDS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const wasSubmitted = useRef(false);
  const isSubmitted = doneMessage !== null;

  const updateField = <K extends keyof VolunteerFields>(key: K, value: VolunteerFields[K]) =>
    setFields((current) => ({ ...current, [key]: value }));

  // Role links outside the form ("Where could you help?") carry data-choice.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-choice]") : null;
      const capacity = capacityForChoice(link?.dataset.choice);
      if (capacity) {
        setDoneMessage(null);
        setStep(1);
        setFields((current) => ({ ...current, capacity }));
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Mirror the chosen role in the page's .choice-copy note and highlight its link.
  useEffect(() => {
    const links = Array.from(document.querySelectorAll<HTMLElement>("[data-choice]"));
    const active = links.find((link) => fields.capacity && capacityForChoice(link.dataset.choice) === fields.capacity);
    const note = document.querySelector<HTMLElement>(".choice-copy");
    if (note) {
      note.hidden = !active;
      note.textContent = active
        ? `${active.querySelector("h3")?.textContent ?? ""} · ${active.querySelector("p")?.textContent ?? ""}`
        : "";
    }
    for (const link of links) link.classList.toggle("picked", link === active);
  }, [fields.capacity]);

  useEffect(() => {
    if (isSubmitted) doneRef.current?.focus();
    else if (wasSubmitted.current) (formRef.current?.elements[0] as HTMLElement | undefined)?.focus();
    wasSubmitted.current = isSubmitted;
  }, [isSubmitted]);

  // Focus a field once its step is rendered (after Continue, Back or a validation error).
  useEffect(() => {
    if (!pendingFocus) return;
    const element = formRef.current?.elements.namedItem(pendingFocus);
    if (element instanceof HTMLElement) element.focus();
    setPendingFocus(null);
  }, [pendingFocus, step]);

  const goBack = () => {
    setErrorMessage(null);
    setStep(1);
    setPendingFocus("capacity");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const parsed = volunteerFormSchema.safeParse(fields);
    const issues = parsed.success ? [] : parsed.error.issues;

    // A problem with a first-screen field always returns there, so it can be corrected.
    const stepOneIssue = issues.find((issue) => STEP_ONE_FIELDS.includes(String(issue.path[0])));
    if (stepOneIssue) {
      setErrorMessage(stepOneIssue.message || "Please check the form and try again.");
      setStep(1);
      setPendingFocus(String(stepOneIssue.path[0]));
      return;
    }

    if (step === 1) {
      setStep(2);
      setPendingFocus("phone");
      return;
    }

    if (!parsed.success) {
      setErrorMessage(issues[0]?.message ?? "Please check the form and try again.");
      setPendingFocus(issues[0]?.path[0] === "receiveUpdates" ? "receiveUpdates" : "phone");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/volunteer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const result: Partial<VolunteerApiResponse> = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        setErrorMessage(result.message || "Something went wrong. Please try again.");
        return;
      }

      setFields(EMPTY_FIELDS);
      setStep(1);
      setDoneMessage(
        result.message || "We’ve received your application. The team will review it and reply by email."
      );
    } catch {
      setErrorMessage("Network error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <p className="notice">All fields are required unless marked optional.</p>
      <form ref={formRef} onSubmit={handleSubmit} hidden={isSubmitted} aria-busy={isSubmitting}>
        {step === 1 ? (
        <>
        <label>
          Area of interest
          <select
            name="capacity"
            required
            value={fields.capacity}
            onChange={(e) => updateField("capacity", e.target.value as Capacity | "")}
          >
            <option value="">Choose an option</option>
            {ROLES.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
        </label>
        <div className="pair-fields">
          <label>
            Your name
            <input
              name="name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
              value={fields.name}
              onChange={(e) => updateField("name", e.target.value)}
            />
          </label>
          <label>
            Email address
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={fields.email}
              onChange={(e) => updateField("email", e.target.value)}
            />
          </label>
        </div>
        <div className="pair-fields location-fields">
          <label>
            State
            <input
              name="state"
              type="text"
              required
              minLength={2}
              maxLength={100}
              autoComplete="address-level1"
              value={fields.state}
              onChange={(e) => updateField("state", e.target.value)}
            />
          </label>
          <label>
            Country
            <input
              name="country"
              type="text"
              required
              minLength={2}
              maxLength={100}
              autoComplete="country-name"
              value={fields.country}
              onChange={(e) => updateField("country", e.target.value)}
            />
          </label>
        </div>
        <label>
          Availability and relevant experience
          <textarea
            name="additionalHelp"
            rows={4}
            required
            minLength={10}
            maxLength={1000}
            value={fields.additionalHelp}
            onChange={(e) => updateField("additionalHelp", e.target.value)}
          />
        </label>
        {errorMessage && (
          <p className="notice form-error" role="alert">
            {errorMessage}
          </p>
        )}
        <button type="submit" className="btn">
          Continue
          <ArrowRight />
        </button>
        </>
        ) : (
        <>
        <label>
          Phone number
          <input
            name="phone"
            type="tel"
            required
            minLength={10}
            maxLength={20}
            autoComplete="tel"
            value={fields.phone}
            onChange={(e) => updateField("phone", e.target.value)}
          />
        </label>
        <label className="check">
          <input
            name="receiveUpdates"
            type="checkbox"
            checked={fields.receiveUpdates}
            onChange={(e) => updateField("receiveUpdates", e.target.checked)}
          />
          Email me CKSI news and volunteer updates (optional)
        </label>
        {errorMessage && (
          <p className="notice form-error" role="alert">
            {errorMessage}
          </p>
        )}
        <button type="button" className="textlink" onClick={goBack} disabled={isSubmitting}>
          <span>Back to edit details</span>
        </button>
        <button type="submit" className="btn" disabled={isSubmitting}>
          {isSubmitting ? "Sending…" : "Send application"}
          <ArrowRight />
        </button>
        </>
        )}
      </form>
      <div className="done" tabIndex={-1} hidden={!isSubmitted} ref={doneRef}>
        <CircleCheck />
        <h3>Thanks for offering your time.</h3>
        <p>{doneMessage}</p>
        <button className="textlink" type="button" onClick={() => setDoneMessage(null)}>
          <span>Start again</span>
          <RotateCcw />
        </button>
      </div>
    </>
  );
}

function ArrowRight() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-arrow-right" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
  );
}

function CircleCheck() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-circle-check" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path></svg>
  );
}

function RotateCcw() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-rotate-ccw" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>
  );
}
