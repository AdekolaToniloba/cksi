"use client";

import "@/components/forms/cksi-forms.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DONATION_STATUS_TOKEN_KEY } from "@/components/donate/donation-status-token";

type Currency = "NGN" | "USD";
type Method = "card" | "transfer";
type Step = "choose" | "review" | "notice";

export type BankDetails = {
  bankName: string;
  accountNumber: string;
  accountName: string;
};

type DonateFormProps = {
  /** Card checkout can be started (Bachs configured and, for live, approved). */
  cardAvailable: boolean;
  /** CKSI's confirmed UBA details, or null until they are confirmed. */
  bankDetails: BankDetails | null;
  /** The donor came back from a cancelled checkout. */
  cancelled?: boolean;
};

const PRESETS: Record<Currency, number[]> = {
  NGN: [5000, 10000, 50000, 100000],
  USD: [10, 25, 50, 100],
};
const DEFAULT_CHOICE = 1;
const MAX_AMOUNT = 999_999_999;
const AMOUNT_PATTERN = /^\d{1,12}(\.\d{1,2})?$/;

function format(currency: Currency, amount: number) {
  return (currency === "USD" ? "$" : "₦") + amount.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function isValidAmount(value: string) {
  const amount = Number(value);
  return AMOUNT_PATTERN.test(value) && amount >= 1 && amount <= MAX_AMOUNT;
}

function localDate() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function DonateForm({ cardAvailable, bankDetails, cancelled = false }: DonateFormProps) {
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [method, setMethod] = useState<Method>(cardAvailable ? "card" : "transfer");
  const [choice, setChoice] = useState(DEFAULT_CHOICE);
  const [custom, setCustom] = useState("");
  const [step, setStep] = useState<Step>("choose");
  const [donor, setDonor] = useState({ name: "", email: "", phone: "", anonymous: false, receipt: true });
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copyNote, setCopyNote] = useState("");
  const [revealBank, setRevealBank] = useState(0);
  // The copy button is rendered one commit after mount, so the shell's prototype .copy-account binding
  // (bound when the route mounts) never attaches a second, DOM-writing handler to it.
  const [mounted, setMounted] = useState(false);
  const [notice, setNotice] = useState({ amount: "", transferDate: "", senderName: "", email: "" });
  const [noticeState, setNoticeState] = useState<{ kind: "idle" | "sending" | "sent" | "error"; message?: string }>({
    kind: "idle",
  });

  const bankRef = useRef<HTMLElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const previousStep = useRef<Step>("choose");

  const amount = custom !== "" ? custom : String(PRESETS[currency][choice]);
  const amountIsValid = isValidAmount(amount);

  // Links such as /donate?currency=USD&amount=25 or ?method=transfer preselect the gift.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested: Currency = params.get("currency") === "USD" ? "USD" : "NGN";
    const nextMethod: Method =
      !cardAvailable || (requested === "NGN" && params.get("method") === "transfer") ? "transfer" : "card";
    const nextCurrency: Currency = nextMethod === "transfer" ? "NGN" : requested;
    setMethod(nextMethod);
    setCurrency(nextCurrency);
    const initial = Number(params.get("amount"));
    if (nextCurrency === requested && initial >= 1 && initial <= MAX_AMOUNT) {
      const preset = PRESETS[nextCurrency].indexOf(initial);
      if (preset >= 0) setChoice(preset);
      else setCustom(String(initial));
    }
  }, [cardAvailable]);

  // Direct transfers to CKSI's account are naira only.
  useEffect(() => {
    if (method === "transfer" && currency === "USD") {
      setCurrency("NGN");
      setCustom("");
      setChoice(DEFAULT_CHOICE);
    }
  }, [method, currency]);

  // "Show transfer details" buttons elsewhere on the page ([data-show-bank], deliberately not the prototype's
  // .show-bank hook) open the bank panel.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-show-bank]")) return;
      setStep("choose");
      setMethod("transfer");
      setRevealBank((n) => n + 1);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Move focus into whichever step replaced the previous one.
  useEffect(() => {
    if (previousStep.current !== step) {
      const id = { choose: "giving", review: "giving-review", notice: "transfer-notice" }[step];
      document
        .getElementById(id)
        ?.querySelector<HTMLElement>("input:not([disabled]), button:not([disabled])")
        ?.focus();
    }
    previousStep.current = step;
  }, [step]);

  // Declared after the step effect so the bank panel keeps focus when it wins.
  useEffect(() => {
    if (!revealBank) return;
    bankRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    bankRef.current?.focus({ preventScroll: true });
  }, [revealBank]);

  useEffect(() => {
    if (noticeState.kind === "sent") doneRef.current?.focus();
  }, [noticeState.kind]);

  useEffect(() => {
    setMounted(true);
    return () => clearTimeout(copyTimer.current);
  }, []);

  const chooseCurrency = (next: Currency) => {
    if (next === currency) return;
    setCurrency(next);
    setCustom("");
    setChoice(DEFAULT_CHOICE);
    setError(null);
  };

  const chooseMethod = (next: Method) => {
    if (next === "card" && !cardAvailable) return;
    setMethod(next);
    setError(null);
  };

  const copyAccountNumber = async () => {
    if (!bankDetails) return;
    try {
      await navigator.clipboard.writeText(bankDetails.accountNumber);
      setCopyNote("Account number copied.");
    } catch {
      setCopyNote("Copying didn’t work. Select the number to copy it.");
    }
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyNote(""), 4000);
  };

  const continueGift = (event: React.FormEvent) => {
    event.preventDefault();
    if (method === "card") {
      if (!cardAvailable || !amountIsValid) return;
      setError(null);
      setStep("review");
      return;
    }
    if (!bankDetails) return;
    setNotice((current) => ({
      ...current,
      amount: amountIsValid ? amount : current.amount,
      transferDate: current.transferDate || localDate(),
    }));
    setNoticeState({ kind: "idle" });
    setStep("notice");
  };

  const startCardCheckout = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsProcessing(true);
    setError(null);

    try {
      const response = await fetch("/api/donations/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          currency,
          donorName: donor.anonymous ? undefined : donor.name || undefined,
          donorEmail: donor.email,
          donorPhone: donor.phone || undefined,
          isAnonymous: donor.anonymous,
          receiptRequested: donor.receipt,
        }),
      });
      const result: { success?: boolean; checkoutUrl?: string; statusToken?: string; error?: string } =
        await response.json().catch(() => ({}));

      if (!response.ok || !result.checkoutUrl || !result.statusToken) {
        setError(result.error ?? "We could not start the payment. Please try again.");
        setIsProcessing(false);
        return;
      }

      // The token lets this browser tab check the donation's status afterwards.
      try {
        sessionStorage.setItem(DONATION_STATUS_TOKEN_KEY, result.statusToken);
      } catch {
        // Storage can be unavailable (private mode); the payment still works.
      }
      window.location.assign(result.checkoutUrl);
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
      setIsProcessing(false);
    }
  };

  const sendNotice = async (event: React.FormEvent) => {
    event.preventDefault();
    setNoticeState({ kind: "sending" });
    try {
      const response = await fetch("/api/donations/transfer-notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...notice, currency: "NGN" }),
      });
      const result: { success?: boolean; message?: string; error?: string } = await response
        .json()
        .catch(() => ({}));
      if (!response.ok || !result.success) {
        setNoticeState({ kind: "error", message: result.error ?? "We could not send your notice. Please try again." });
        return;
      }
      setNoticeState({ kind: "sent", message: result.message });
    } catch {
      setNoticeState({ kind: "error", message: "We could not reach the server. Please try again." });
    }
  };

  const finishNotice = () => {
    setNotice({ amount: "", transferDate: "", senderName: "", email: "" });
    setNoticeState({ kind: "idle" });
    setStep("choose");
  };

  const methodHint =
    method === "card"
      ? "You’ll pay on Bachs’ secure checkout. CKSI never sees your card details."
      : bankDetails
        ? "Transfer from your banking app, then let us know so we can match your gift."
        : cardAvailable
          ? "Choose Card to give online now."
          : "Card payments are temporarily unavailable.";

  const total =
    method === "card"
      ? amountIsValid
        ? `Review ${format(currency, Number(amount))}`
        : "Check your amount"
      : bankDetails
        ? "I’ve made a transfer"
        : "Transfer details unavailable";

  const canContinue = method === "card" ? cardAvailable && amountIsValid : !!bankDetails;
  const noticeAmountIsValid = isValidAmount(notice.amount);

  return (
    <>
      <p className="notice">
        {cancelled
          ? "Checkout closed before we received a payment confirmation. If you were charged, your gift will still be confirmed. Otherwise, you can try again below."
          : "One-time donation. Card gifts are paid on Bachs’ secure checkout."}
      </p>
      {step === "choose" && (
          <form id="giving" autoComplete="off" onSubmit={continueGift}>
            <fieldset>
              <legend>Payment method</legend>
              <div className="switch">
                <button
                  type="button"
                  data-method="card"
                  aria-pressed={method === "card"}
                  disabled={!cardAvailable}
                  onClick={() => chooseMethod("card")}
                >
                  <CreditCardIcon /> Card
                </button>
                <button
                  type="button"
                  data-method="transfer"
                  aria-controls="transfer-details"
                  aria-expanded={method === "transfer"}
                  aria-pressed={method === "transfer"}
                  onClick={() => chooseMethod("transfer")}
                >
                  <LandmarkIcon /> Bank transfer
                </button>
              </div>
            </fieldset>
            <section
              className="bank-panel"
              id="transfer-details"
              aria-label="Naira transfer details"
              hidden={method !== "transfer"}
              ref={bankRef}
              tabIndex={-1}
            >
              <div className="bank-title">
                Direct transfer in naira <LandmarkIcon />
              </div>
              {bankDetails ? (
                <>
                  <dl>
                    <div>
                      <dt>Bank</dt>
                      <dd>{bankDetails.bankName}</dd>
                    </div>
                    <div>
                      <dt>Account name</dt>
                      <dd>{bankDetails.accountName}</dd>
                    </div>
                    <div className="number-line">
                      <dt>Account number</dt>
                      <dd>
                        <strong id="account-number">{bankDetails.accountNumber}</strong>
                        {mounted && (
                        <button
                          type="button"
                          className="copy-account"
                          aria-label="Copy account number"
                          onClick={copyAccountNumber}
                        >
                          <CopyIcon />
                          <span>Copy</span>
                        </button>
                        )}
                      </dd>
                    </div>
                  </dl>
                  <div role="status" className="copy-note">
                    {copyNote}
                  </div>
                  <p>
                    Check the account name in your banking app. CKSI confirms transfers after matching them to its
                    bank statement, which can take a few working days. CKSI will never ask for your bank login, PIN,
                    OTP or BVN.
                  </p>
                </>
              ) : (
                <p>
                  Our bank transfer details are being confirmed. Please{" "}
                  <Link href="/contact?topic=donation">contact us</Link> and we’ll share them with you.
                </p>
              )}
            </section>
            <fieldset hidden={method === "transfer"}>
              <legend>Currency</legend>
              <div className="switch">
                <button
                  type="button"
                  data-currency="NGN"
                  aria-pressed={currency === "NGN"}
                  onClick={() => chooseCurrency("NGN")}
                >
                  NGN (₦)
                </button>
                <button
                  type="button"
                  data-currency="USD"
                  aria-pressed={currency === "USD"}
                  onClick={() => chooseCurrency("USD")}
                >
                  USD ($)
                </button>
              </div>
            </fieldset>
            <fieldset>
              <legend>Amount</legend>
              <div className="amounts">
                {PRESETS[currency].map((preset, index) => (
                  <button
                    key={preset}
                    type="button"
                    data-amount={preset}
                    aria-pressed={custom === "" && choice === index}
                    onClick={() => {
                      setCustom("");
                      setChoice(index);
                    }}
                  >
                    {format(currency, preset)}
                  </button>
                ))}
              </div>
            </fieldset>
            <label>
              Other amount <span id="currency">{currency === "USD" ? "($)" : "(₦)"}</span>
              <input
                type="number"
                min="1"
                step=".01"
                max={MAX_AMOUNT}
                inputMode="decimal"
                name="custom"
                placeholder="Enter a custom amount"
                value={custom}
                onChange={(event) => setCustom(event.target.value)}
              />
            </label>

            <p id="methodhint">{methodHint}</p>
            <button type="submit" className="btn" disabled={!canContinue}>
              <span id="total" aria-live="polite">
                {total}
              </span>{" "}
              <ArrowRight />
            </button>
          </form>
        )}

        {step === "review" && (
          <form id="giving-review" onSubmit={startCardCheckout} aria-busy={isProcessing}>
            <div className="summary-row">
              <span>One-time gift</span>
              <strong>{format(currency, Number(amount))}</strong>
            </div>
            <div className="summary-row">
              <span>Method</span>
              <b>Card</b>
            </div>
            <div className="pair-fields">
              <label>
                Your name (optional)
                <input
                  name="donorName"
                  type="text"
                  maxLength={120}
                  autoComplete="name"
                  disabled={donor.anonymous}
                  value={donor.anonymous ? "" : donor.name}
                  onChange={(event) => setDonor({ ...donor, name: event.target.value })}
                />
              </label>
              <label>
                Email address
                <input
                  name="donorEmail"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  value={donor.email}
                  onChange={(event) => setDonor({ ...donor, email: event.target.value })}
                />
              </label>
            </div>
            <label>
              Phone number (optional)
              <input
                name="donorPhone"
                type="tel"
                maxLength={30}
                autoComplete="tel"
                value={donor.phone}
                onChange={(event) => setDonor({ ...donor, phone: event.target.value })}
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                name="isAnonymous"
                checked={donor.anonymous}
                onChange={(event) => setDonor({ ...donor, anonymous: event.target.checked })}
              />
              Make this donation anonymously
            </label>
            <label className="check">
              <input
                type="checkbox"
                name="receiptRequested"
                checked={donor.receipt}
                onChange={(event) => setDonor({ ...donor, receipt: event.target.checked })}
              />
              Email me a receipt for this donation
            </label>
            {error && (
              <p className="notice form-error" role="alert">
                {error}
              </p>
            )}
            <p id="methodhint">You’ll pay on Bachs’ secure checkout. CKSI never sees your card details.</p>
            <div className="actions">
              <button type="submit" className="btn" disabled={isProcessing}>
                <span aria-live="polite">
                  {isProcessing ? "Opening secure checkout…" : `Donate ${format(currency, Number(amount))}`}
                </span>{" "}
                <ArrowRight />
              </button>
              <button type="button" className="textlink" disabled={isProcessing} onClick={() => setStep("choose")}>
                <span>Edit gift</span>
                <ArrowRight />
              </button>
            </div>
          </form>
        )}

        {step === "notice" && (
          <>
            <form
              id="transfer-notice"
              onSubmit={sendNotice}
              hidden={noticeState.kind === "sent"}
              aria-busy={noticeState.kind === "sending"}
            >
              <div className="summary-row">
                <span>Bank transfer</span>
                {noticeAmountIsValid && <strong>{format("NGN", Number(notice.amount))}</strong>}
              </div>
              <p>Tell us about your transfer so we can match it on our bank statement. This is not a receipt.</p>
              <div className="pair-fields">
                <label>
                  Amount (₦)
                  <input
                    name="amount"
                    type="number"
                    min="1"
                    step=".01"
                    max={MAX_AMOUNT}
                    inputMode="decimal"
                    required
                    value={notice.amount}
                    onChange={(event) => setNotice({ ...notice, amount: event.target.value })}
                  />
                </label>
                <label>
                  Transfer date
                  <input
                    name="transferDate"
                    type="date"
                    required
                    value={notice.transferDate}
                    onChange={(event) => setNotice({ ...notice, transferDate: event.target.value })}
                  />
                </label>
              </div>
              <div className="pair-fields">
                <label>
                  Name on the sending account
                  <input
                    name="senderName"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    value={notice.senderName}
                    onChange={(event) => setNotice({ ...notice, senderName: event.target.value })}
                  />
                </label>
                <label>
                  Your email
                  <input
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={notice.email}
                    onChange={(event) => setNotice({ ...notice, email: event.target.value })}
                  />
                </label>
              </div>
              {noticeState.kind === "error" && (
                <p className="notice form-error" role="alert">
                  {noticeState.message}
                </p>
              )}
              <div className="actions">
                <button type="submit" className="btn" disabled={noticeState.kind === "sending"}>
                  <span>{noticeState.kind === "sending" ? "Sending…" : "Send transfer notice"}</span> <ArrowRight />
                </button>
                <button type="button" className="textlink" onClick={() => setStep("choose")}>
                  <span>Back to transfer details</span>
                  <ArrowRight />
                </button>
              </div>
            </form>
            <div className="done" tabIndex={-1} hidden={noticeState.kind !== "sent"} ref={doneRef}>
              <CircleCheck />
              <h3>Thank you for letting us know.</h3>
              <p>
                {noticeState.message ??
                  "We’ll match your transfer against our bank statement, which can take a few working days. This is not a receipt."}
              </p>
              <button className="textlink" type="button" onClick={finishNotice}>
                <span>Back to donation</span>
                <RotateCcw />
              </button>
            </div>
          </>
        )}
    </>
  );
}

function ArrowRight() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-arrow-right" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
  );
}

function CreditCardIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-credit-card" aria-hidden="true"><rect width="20" height="14" x="2" y="5" rx="2"></rect><line x1="2" x2="22" y1="10" y2="10"></line></svg>
  );
}

function LandmarkIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-landmark" aria-hidden="true"><line x1="3" x2="21" y1="22" y2="22"></line><line x1="6" x2="6" y1="18" y2="11"></line><line x1="10" x2="10" y1="18" y2="11"></line><line x1="14" x2="14" y1="18" y2="11"></line><line x1="18" x2="18" y1="18" y2="11"></line><polygon points="12 2 20 7 4 7"></polygon></svg>
  );
}

function CopyIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-copy" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path></svg>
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
