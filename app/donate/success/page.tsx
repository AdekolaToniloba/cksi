"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DONATION_STATUS_TOKEN_KEY } from "@/components/donate/donation-status-token";

type DonationState =
  | { kind: "checking" }
  | { kind: "confirmed"; amount: string; currency: string }
  | { kind: "pending" }
  | { kind: "under_review" }
  | { kind: "failed" }
  | { kind: "expired" }
  | { kind: "unknown" };

const POLL_INTERVAL_MS = 3_000;
const MAX_POLLS = 40; // about two minutes

function formatAmount(amount: string, currency: string) {
  const symbol = currency === "NGN" ? "₦" : currency === "USD" ? "$" : `${currency} `;
  return `${symbol}${Number(amount).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

const COPY: Record<Exclude<DonationState["kind"], "confirmed">, { title: string; note: string }> = {
  checking: { title: "Checking your gift", note: "Checking your donation…" },
  pending: {
    title: "Awaiting confirmation",
    note: "Your payment is being confirmed. This usually takes a few seconds; you can keep this page open. If you completed the payment, you do not need to pay again.",
  },
  under_review: {
    title: "Under review",
    note: "We received a payment that our team needs to check before confirming it. We will contact you if anything else is needed. Please do not pay again.",
  },
  failed: { title: "Payment not completed", note: "No donation was taken. You can try again from the donate page." },
  expired: { title: "Checkout expired", note: "No donation was taken. You can try again from the donate page." },
  unknown: {
    title: "Status unavailable",
    note: "We could not find a payment in progress in this browser tab. If you completed a payment, it will be confirmed once our payment provider notifies us.",
  },
};

export default function DonationSuccessPage() {
  const [state, setState] = useState<DonationState>({ kind: "checking" });

  useEffect(() => {
    let token: string | null = null;
    try {
      token = sessionStorage.getItem(DONATION_STATUS_TOKEN_KEY);
    } catch {
      token = null;
    }
    if (!token) {
      setState({ kind: "unknown" });
      return;
    }

    let polls = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const check = async () => {
      polls += 1;
      try {
        const response = await fetch("/api/donations/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const result: { status?: string; amount?: string; currency?: string } = await response
          .json()
          .catch(() => ({}));

        if (cancelled) return;
        if (response.status === 404) return setState({ kind: "unknown" });

        switch (result.status) {
          case "confirmed":
            return setState({ kind: "confirmed", amount: result.amount ?? "0", currency: result.currency ?? "" });
          case "failed":
            return setState({ kind: "failed" });
          case "expired":
            return setState({ kind: "expired" });
          case "under_review":
            return setState({ kind: "under_review" });
        }
      } catch {
        // Network trouble is not a payment failure; keep showing "pending".
      }

      if (cancelled) return;
      setState({ kind: "pending" });
      if (polls < MAX_POLLS) timer = setTimeout(check, POLL_INTERVAL_MS);
    };

    check();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const confirmed = state.kind === "confirmed";
  const { title, note } = confirmed
    ? { title: "Gift confirmed", note: `Your donation of ${formatAmount(state.amount, state.currency)} has been confirmed.` }
    : COPY[state.kind];
  const retry = state.kind === "failed" || state.kind === "expired";

  return (
    <>
      <section className="wrap pad receipt">
        <div>
          <img className="print print-umbrella" src="/cksi/umbrella.svg" alt="" />
          <div className="meta">Donation status</div>
          {confirmed ? (
            <h1>
              Thank you <em>for your support.</em>
            </h1>
          ) : (
            <h1>
              Your gift <em>status.</em>
            </h1>
          )}
          <p className="lead">We check every card payment with our payment provider before confirming it.</p>
          <div className="sheet">
            <div className="summary-row">
              <span data-kind="">Card</span>
              {confirmed && <strong data-total="">{formatAmount(state.amount, state.currency)}</strong>}
            </div>
            <h2 id="result" aria-live="polite">
              {title}
            </h2>
            <p id="status-note">{note}</p>
            <div className="actions">
              {retry ? (
                <Link href="/donate" className="btn">
                  <span>Try again</span>
                  <ArrowRight />
                </Link>
              ) : (
                <Link href="/" className="btn">
                  <span>Return home</span>
                  <ArrowRight />
                </Link>
              )}
              <Link href="/contact?topic=donation" className="textlink">
                <span>Donation support</span>
                <ArrowRight />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function ArrowRight() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-arrow-right" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
  );
}
