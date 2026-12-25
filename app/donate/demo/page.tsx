"use client";

// A no-money preview of the donation review step. It never calls a payment,
// transfer or status API and never links to the real success page.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Currency = "NGN" | "USD";
type Method = "card" | "transfer";

const MAX_AMOUNT = 999_999_999;
const DEFAULT_AMOUNT: Record<Currency, string> = { NGN: "10000", USD: "25" };

function isValidAmount(value: string) {
  const amount = Number(value);
  return /^\d{1,12}(\.\d{1,2})?$/.test(value) && amount >= 1 && amount <= MAX_AMOUNT;
}

function format(currency: Currency, amount: number) {
  return (currency === "USD" ? "$" : "₦") + amount.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export default function DonateDemoPage() {
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [method, setMethod] = useState<Method>("card");
  const [amount, setAmount] = useState(DEFAULT_AMOUNT.NGN);
  const [isEditing, setIsEditing] = useState(false);
  const controlsRef = useRef<HTMLFormElement>(null);

  // Focus the first control once the form is visible.
  useEffect(() => {
    if (isEditing) (controlsRef.current?.elements[0] as HTMLElement | undefined)?.focus();
  }, [isEditing]);

  // Sample values may arrive as ?currency=&method=&amount= (as in the design preview).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextCurrency: Currency = params.get("currency") === "USD" ? "USD" : "NGN";
    const raw = params.get("amount") ?? "";
    setCurrency(nextCurrency);
    setMethod(nextCurrency === "NGN" && params.get("method") === "transfer" ? "transfer" : "card");
    setAmount(isValidAmount(raw) ? raw : DEFAULT_AMOUNT[nextCurrency]);
  }, []);

  const transfer = method === "transfer";
  const amountIsValid = isValidAmount(amount);

  const chooseMethod = (next: Method) => {
    setMethod(next);
    // Transfers are naira only.
    if (next === "transfer" && currency === "USD") {
      setCurrency("NGN");
      setAmount(DEFAULT_AMOUNT.NGN);
    }
  };

  const chooseCurrency = (next: Currency) => {
    if (next === currency) return;
    setCurrency(next);
    setAmount(DEFAULT_AMOUNT[next]);
  };

  return (
    <>
      <section className="wrap pad receipt">
        <div>
          <img className="print print-letter" src="/cksi/letter.svg" alt="" />
          <div className="meta">Donation preview</div>
          <h1>
            Review <em>your gift.</em>
          </h1>
          <p className="lead">You’re reviewing a sample donation. Nothing can be paid or sent from this page.</p>
          <div className="sheet">
            <div className="summary-row">
              <span>One-time gift</span>
              <strong data-total="">{amountIsValid ? format(currency, Number(amount)) : "Check the amount"}</strong>
            </div>
            <div className="summary-row">
              <span>Method</span>
              <b data-kind="">{transfer ? "Bank transfer" : "Card"}</b>
            </div>
            <section className="bank-panel" id="transfer-details" aria-label="Sample naira transfer details" hidden={!transfer}>
              <div className="bank-title">
                Direct transfer in naira <LandmarkIcon />
              </div>
              <dl>
                <div>
                  <dt>Bank</dt>
                  <dd>Sample bank</dd>
                </div>
                <div>
                  <dt>Account name</dt>
                  <dd>Sample account name</dd>
                </div>
                <div className="number-line">
                  <dt>Account number</dt>
                  <dd>
                    <strong id="account-number">0000000000</strong>
                  </dd>
                </div>
              </dl>
              <p>
                Sample details only. CKSI’s real account details appear on the donation page once they have been
                confirmed.
              </p>
            </section>
            <form
              id="sample-controls"
              ref={controlsRef}
              aria-label="Revise example"
              autoComplete="off"
              hidden={!isEditing}
              onSubmit={(event) => event.preventDefault()}
            >
              <div className="pair-fields">
                <label>
                  Sample method
                  <select name="method" value={method} onChange={(event) => chooseMethod(event.target.value as Method)}>
                    <option value="card">Card</option>
                    <option value="transfer">Bank transfer</option>
                  </select>
                </label>
                <label>
                  Sample currency
                  <select
                    name="currency"
                    value={currency}
                    disabled={transfer}
                    onChange={(event) => chooseCurrency(event.target.value as Currency)}
                  >
                    <option value="NGN">NGN (₦)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </label>
              </div>
              <label>
                Sample amount
                <input
                  name="amount"
                  type="number"
                  min="1"
                  step=".01"
                  max={MAX_AMOUNT}
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </label>
            </form>
            <p id="demo-note">
              {transfer
                ? "This preview shows a transfer awaiting confirmation. Please do not send money."
                : "This preview never asks for card details, and nothing is charged."}
            </p>
            <div className="actions">
              <Link href="/donate" className="btn">
                <span>Make a real donation</span>
                <ArrowRight />
              </Link>
              <button
                type="button"
                className="textlink"
                aria-expanded={isEditing}
                aria-controls="sample-controls"
                onClick={() => setIsEditing((current) => !current)}
              >
                <span>{isEditing ? "Done editing" : "Revise example"}</span>
                <ArrowRight />
              </button>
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

function LandmarkIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-landmark" aria-hidden="true"><line x1="3" x2="21" y1="22" y2="22"></line><line x1="6" x2="6" y1="18" y2="11"></line><line x1="10" x2="10" y1="18" y2="11"></line><line x1="14" x2="14" y1="18" y2="11"></line><line x1="18" x2="18" y1="18" y2="11"></line><polygon points="12 2 20 7 4 7"></polygon></svg>
  );
}
