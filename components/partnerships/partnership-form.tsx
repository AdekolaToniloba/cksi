"use client";

import "@/components/forms/cksi-forms.css";
import { useEffect, useRef, useState } from "react";
import { newSubmissionKey } from "@/components/forms/submission-key";

const PARTNERSHIP_INTERESTS = {
  school: "Schools & universities",
  community: "Community organisations",
  corporate: "Companies & funders",
  health: "Healthcare partners",
} as const;

type Interest = keyof typeof PARTNERSHIP_INTERESTS;

type ProposalFields = {
  organization: string;
  name: string;
  email: string;
  interest: Interest | "";
  summary: string;
};

const EMPTY_PROPOSAL: ProposalFields = {
  organization: "",
  name: "",
  email: "",
  interest: "",
  summary: "",
};

const NAME_PART_MAX = 80; // the contact API's firstName/lastName limit

// "Your name" is split at the first whitespace into the API's firstName/lastName.
function splitFullName(value: string): { firstName: string; lastName: string } | { error: string } {
  const match = /^(\S+)\s+(\S[\s\S]*)$/.exec(value.trim());
  if (!match) return { error: "Please enter both your given name and family name." };
  const [, firstName, lastName] = match;
  if (firstName.length > NAME_PART_MAX) return { error: `Your given name must be ${NAME_PART_MAX} characters or fewer.` };
  if (lastName.length > NAME_PART_MAX) return { error: `Your family name must be ${NAME_PART_MAX} characters or fewer.` };
  return { firstName, lastName };
}

function nameError(value: string) {
  if (!value.trim()) return "";
  const result = splitFullName(value);
  return "error" in result ? result.error : "";
}

function isInterest(value: string | undefined): value is Interest {
  return !!value && Object.prototype.hasOwnProperty.call(PARTNERSHIP_INTERESTS, value);
}

export function PartnershipForm() {
  const [fields, setFields] = useState<ProposalFields>(EMPTY_PROPOSAL);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const wasSubmitted = useRef(false);
  const submissionKey = useRef<string | undefined>(undefined);

  const updateField = <K extends keyof ProposalFields>(key: K, value: ProposalFields[K]) =>
    setFields((current) => ({ ...current, [key]: value }));

  // "Ways to work together" links on the page carry data-choice.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-choice]") : null;
      const choice = link?.dataset.choice;
      if (isInterest(choice)) {
        setIsSubmitted(false);
        setFields((current) => ({ ...current, interest: choice }));
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Mirror the chosen interest in the page's .choice-copy note and highlight its link.
  useEffect(() => {
    const links = Array.from(document.querySelectorAll<HTMLElement>("[data-choice]"));
    const active = links.find((link) => link.dataset.choice === fields.interest);
    const note = document.querySelector<HTMLElement>(".choice-copy");
    if (note) {
      note.hidden = !active;
      note.textContent = active
        ? `${active.querySelector("h3")?.textContent ?? ""} · ${active.querySelector("p")?.textContent ?? ""}`
        : "";
    }
    for (const link of links) link.classList.toggle("picked", link === active);
  }, [fields.interest]);

  useEffect(() => {
    if (isSubmitted) doneRef.current?.focus();
    else if (wasSubmitted.current) (formRef.current?.elements[0] as HTMLElement | undefined)?.focus();
    wasSubmitted.current = isSubmitted;
  }, [isSubmitted]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fields.interest) return;
    const name = splitFullName(fields.name);
    if ("error" in name) {
      setErrorMessage(name.error);
      nameRef.current?.focus();
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);

    // Proposals go to the same destination as the contact form, tagged "Partnership".
    const message = [
      `Organisation: ${fields.organization.trim()}`,
      `Partnership interest: ${PARTNERSHIP_INTERESTS[fields.interest]}`,
      "",
      fields.summary.trim(),
    ].join("\n");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: name.firstName,
          lastName: name.lastName,
          email: fields.email,
          subject: "partnership",
          topic: "partnerships",
          source: "partnership",
          submissionKey: (submissionKey.current ??= newSubmissionKey()),
          message,
        }),
      });
      const result: { success?: boolean; message?: string } = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        setErrorMessage(result.message ?? "We could not send your proposal. Please try again.");
        return;
      }

      submissionKey.current = undefined;
      setFields(EMPTY_PROPOSAL);
      setIsSubmitted(true);
    } catch {
      setErrorMessage("We could not reach the server. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <p className="notice">We reply by email, usually within 2 business days.</p>
      <form ref={formRef} onSubmit={handleSubmit} hidden={isSubmitted} aria-busy={isSubmitting}>
        <label>
          Organisation
          <input
            name="organization"
            type="text"
            required
            maxLength={100}
            autoComplete="organization"
            value={fields.organization}
            onChange={(e) => updateField("organization", e.target.value)}
          />
        </label>
        <div className="pair-fields">
          <label>
            Your name
            <input
              ref={nameRef}
              name="name"
              type="text"
              required
              maxLength={NAME_PART_MAX * 2 + 1}
              autoComplete="name"
              placeholder="Given and family name"
              value={fields.name}
              onChange={(e) => {
                e.target.setCustomValidity(nameError(e.target.value));
                updateField("name", e.target.value);
              }}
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
        <label>
          Partnership interest
          <select
            name="interest"
            required
            value={fields.interest}
            onChange={(e) => updateField("interest", e.target.value as Interest | "")}
          >
            <option value="">Choose an option</option>
            {Object.entries(PARTNERSHIP_INTERESTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Your proposal
          <textarea
            name="summary"
            rows={4}
            required
            minLength={10}
            maxLength={4000}
            value={fields.summary}
            onChange={(e) => updateField("summary", e.target.value)}
          />
        </label>
        {errorMessage && (
          <p className="notice form-error" role="alert">
            {errorMessage}
          </p>
        )}
        <button type="submit" className="btn" disabled={isSubmitting}>
          {isSubmitting ? "Sending…" : "Send proposal"}
          <ArrowRight />
        </button>
      </form>
      <div className="done" tabIndex={-1} hidden={!isSubmitted} ref={doneRef}>
        <CircleCheck />
        <h3>Thank you for your proposal.</h3>
        <p>We’ve received it and will reply by email within 2 business days.</p>
        <button className="textlink" type="button" onClick={() => setIsSubmitted(false)}>
          <span>Send another proposal</span>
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
