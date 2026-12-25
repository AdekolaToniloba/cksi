"use client";

import "@/components/forms/cksi-forms.css";
import { useEffect, useRef, useState } from "react";
import type { ContactSubject, ContactTopic } from "@/lib/validations/contact";
import { newSubmissionKey } from "@/components/forms/submission-key";

// The topics from the approved design. Each is sent as a structured `topic`,
// plus the closest legacy `subject` so an older server still accepts it.
const TOPICS = {
  testing: { label: "Genotype testing", subject: "general", topic: "testing" },
  counselling: { label: "Counselling", subject: "general", topic: "counselling" },
  families: { label: "Family support", subject: "general", topic: "family-support" },
  donation: { label: "Donation support", subject: "donation", topic: "donations" },
  volunteer: { label: "Volunteering", subject: "volunteer", topic: "volunteering" },
  partner: { label: "Partnerships", subject: "partnership", topic: "partnerships" },
  press: { label: "Press enquiry", subject: "general", topic: "press" },
  general: { label: "General enquiry", subject: "general", topic: "general" },
} as const satisfies Record<string, { label: string; subject: ContactSubject; topic: ContactTopic }>;

type Topic = keyof typeof TOPICS;

// Links may use either the design's topic names or the API's subject names.
const TOPIC_ALIASES: Readonly<Record<string, Topic>> = Object.freeze(
  Object.assign(Object.create(null) as Record<string, Topic>, { partnership: "partner" })
);

function topicFromParam(raw: string): Topic | undefined {
  if (isTopic(raw)) return raw;
  // Own keys only, so "constructor", "__proto__" etc. never resolve.
  return Object.prototype.hasOwnProperty.call(TOPIC_ALIASES, raw) ? TOPIC_ALIASES[raw] : undefined;
}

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

// Questions offered on the support pages; ?q= carries the chosen indexes.
const PROMPTS: Partial<Record<Topic, string[]>> = {
  testing: [
    "When is the next testing day near me?",
    "Do I need to register, and is there a fee?",
    "What should I bring for myself or my child?",
    "When will I get my result, and who can explain it?",
  ],
  counselling: [
    "How do I arrange a private conversation?",
    "Can someone explain the letters on my result?",
    "Could my partner or a relative join me?",
    "Who can I speak to if I have more questions afterwards?",
  ],
  families: [
    "Is there a group for parents or carers near me?",
    "Can someone help me talk to my child’s school?",
    "Are there sessions our whole family could attend?",
    "Can I talk with someone privately first?",
  ],
};

type ContactFields = {
  topic: Topic | "";
  name: string;
  email: string;
  town: string;
  state: string;
  message: string;
};

const EMPTY_FIELDS: ContactFields = {
  topic: "",
  name: "",
  email: "",
  town: "",
  state: "",
  message: "",
};

function isTopic(value: string): value is Topic {
  return Object.prototype.hasOwnProperty.call(TOPICS, value);
}

export function ContactForm() {
  const [fields, setFields] = useState<ContactFields>(EMPTY_FIELDS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const wasSubmitted = useRef(false);
  const submissionKey = useRef<string | undefined>(undefined);

  const updateField = <K extends keyof ContactFields>(key: K, value: ContactFields[K]) =>
    setFields((current) => ({ ...current, [key]: value }));

  // ?topic= preselects the topic; ?q= prefills chosen support questions.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("topic") ?? "";
    const topic = topicFromParam(raw);
    if (!topic) return;
    const prompts = PROMPTS[topic];
    const q = params.get("q") ?? "";
    const message =
      prompts && /^[0-3]{1,4}$/.test(q) ? prompts.filter((_, i) => q.includes(String(i))).join("\n\n") : "";
    setFields((current) => ({ ...current, topic, message: message || current.message }));
  }, []);

  useEffect(() => {
    if (isSubmitted) doneRef.current?.focus();
    else if (wasSubmitted.current) (formRef.current?.elements[0] as HTMLElement | undefined)?.focus();
    wasSubmitted.current = isSubmitted;
  }, [isSubmitted]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fields.topic) return;
    const name = splitFullName(fields.name);
    if ("error" in name) {
      setErrorMessage(name.error);
      nameRef.current?.focus();
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);

    const topic = TOPICS[fields.topic];
    // The topic travels as a field, so it is not repeated in the message.
    const details = [
      fields.town.trim() ? `Town or city: ${fields.town.trim()}` : "",
      fields.state.trim() ? `State: ${fields.state.trim()}` : "",
    ].filter(Boolean);
    const message = details.length ? [...details, "", fields.message.trim()].join("\n") : fields.message;

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: name.firstName,
          lastName: name.lastName,
          email: fields.email,
          subject: topic.subject,
          topic: topic.topic,
          source: "contact",
          submissionKey: (submissionKey.current ??= newSubmissionKey()),
          message,
        }),
      });
      const result: { success?: boolean; message?: string } = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        // Keep what the visitor typed so they can fix it or try again.
        setErrorMessage(result.message ?? "We could not send your message. Please try again.");
        return;
      }

      submissionKey.current = undefined;
      setFields(EMPTY_FIELDS);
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
          I’m asking about
          <select
            name="topic"
            required
            value={fields.topic}
            onChange={(e) => updateField("topic", e.target.value as Topic | "")}
          >
            <option value="">Choose an option</option>
            {Object.entries(TOPICS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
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
        <div className="pair-fields">
          <label>
            Town or city (optional)
            <input
              name="town"
              type="text"
              maxLength={100}
              autoComplete="address-level2"
              value={fields.town}
              onChange={(e) => updateField("town", e.target.value)}
            />
          </label>
          <label>
            State (optional)
            <input
              name="state"
              type="text"
              maxLength={100}
              autoComplete="address-level1"
              value={fields.state}
              onChange={(e) => updateField("state", e.target.value)}
            />
          </label>
        </div>
        <label>
          Your message
          <small className="privacy">Please leave out test results, medical records and bank details.</small>
          <textarea
            name="message"
            rows={6}
            required
            minLength={10}
            maxLength={4700}
            value={fields.message}
            onChange={(e) => updateField("message", e.target.value)}
          />
        </label>
        {errorMessage && (
          <p className="notice form-error" role="alert">
            {errorMessage}
          </p>
        )}
        <button type="submit" className="btn" disabled={isSubmitting}>
          {isSubmitting ? "Sending…" : "Send enquiry"}
          <ArrowRight />
        </button>
      </form>
      <div className="done" tabIndex={-1} hidden={!isSubmitted} ref={doneRef}>
        <CircleCheck />
        <h3>Thank you for reaching out.</h3>
        <p>We’ve received your message and will reply by email within 2 business days.</p>
        <button className="textlink" type="button" onClick={() => setIsSubmitted(false)}>
          <span>Send another message</span>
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
