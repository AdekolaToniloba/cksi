"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

export function NewsletterSignupForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus({ kind: "submitting" });

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "directory" }),
      });
      const result: { success?: boolean; message?: string } = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !result.success) {
        // Keep the typed email so the visitor can retry.
        setStatus({
          kind: "error",
          message: result.message ?? "We could not subscribe you. Please try again.",
        });
        return;
      }

      setEmail("");
      setStatus({
        kind: "success",
        message: result.message ?? "You have been subscribed to CKSI updates.",
      });
    } catch {
      setStatus({
        kind: "error",
        message: "We could not reach the server. Check your connection and try again.",
      });
    }
  };

  const isSubmitting = status.kind === "submitting";

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex space-x-2">
        <label htmlFor="footer-newsletter-email" className="sr-only">
          Email address
        </label>
        <Input
          id="footer-newsletter-email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          placeholder="Your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={isSubmitting}
          className="flex-1 bg-cksi-warm text-cksi-dark border-gray-600 focus:border-cksi-brand-red rounded-md placeholder:text-gray-400"
        />
        <Button
          type="submit"
          disabled={isSubmitting}
          className="bg-cksi-brand-red hover:bg-cksi-brand-red/90 text-white rounded-full font-semibold px-6"
        >
          {isSubmitting ? "Subscribing..." : "Subscribe"}
        </Button>
      </div>
      <p className="text-xs text-cksi-brand-light/60">
        We only use your email to send CKSI updates.
      </p>
      <p
        role="status"
        aria-live="polite"
        className={
          status.kind === "error" ? "text-sm text-red-300" : "text-sm text-cksi-brand-light/80"
        }
      >
        {status.kind === "success" || status.kind === "error" ? status.message : ""}
      </p>
    </form>
  );
}
