"use client";

import { useRef, useState } from "react";
import { Button, Field, inputClass, LinkButton, Modal } from "@/components/ui";
import { usd, type Billing, type PaidPlan } from "./pricing-data";

export function CheckoutModal({
  plan,
  onClose,
  title,
  amount,
  billing,
  onConfirm,
}: {
  plan: PaidPlan | null;
  onClose: () => void;
  title: string;
  amount: number;
  billing: Billing;
  onConfirm: () => void;
}) {
  const [email, setEmail] = useState("");
  const [card, setCard] = useState("");
  const [errors, setErrors] = useState<{ email?: string; card?: string }>({});
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  function close() {
    onClose();
    window.setTimeout(() => {
      setDone(false);
      setErrors({});
      setCard("");
    }, 150);
  }

  function submit() {
    if (busy.current) return;
    busy.current = true;
    const next: { email?: string; card?: string } = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Enter a valid work email.";
    const digits = card.replace(/\s+/g, "");
    if (!/^\d{12,19}$/.test(digits)) next.card = "Enter a test card number (12-19 digits). No real charge is made.";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      busy.current = false;
      if (next.email) document.getElementById("checkout-email")?.focus();
      else if (next.card) document.getElementById("checkout-card")?.focus();
      return;
    }
    onConfirm();
    setDone(true);
    busy.current = false;
  }

  return (
    <Modal
      open={plan !== null}
      onClose={close}
      title={done ? "You are all set" : `Checkout: ${title}`}
      description={
        done
          ? "This is a demo checkout. No payment was taken."
          : "Demo checkout in USD. Use any test card number. No real payment is taken."
      }
      footer={
        done ? (
          <>
            <Button variant="ghost" onClick={close}>
              Close
            </Button>
            <LinkButton href={plan === "shortlist" ? "/jobs/new" : "/shortlists"} variant="primary" onClick={close}>
              {plan === "shortlist" ? "Post a job" : "Open shortlists"}
            </LinkButton>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" onClick={submit}>
              Confirm order
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div className="rounded-[18px] border border-cobalt/20 bg-cobalt-soft p-5">
          <p className="font-display text-[22px] leading-tight text-ink">{title} activated</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            {plan === "shortlist"
              ? "Post a job and your shortlist will be ready within 48 hours."
              : "Post unlimited jobs. Each one gets a ranked shortlist within 48 hours."}
          </p>
          <p className="mt-3 font-mono text-xs text-ink-2">
            {usd(amount)} {plan === "shortlist" ? "one-time" : billing === "annual" ? "per year" : "per month"}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-[16px] border border-subtle bg-surface px-4 py-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-ink-2">{title}</span>
              <span className="font-mono font-semibold text-ink">
                {usd(amount)}
                <span className="ml-1 font-sans text-xs font-normal text-ink-3">
                  {plan === "shortlist" ? "one-time" : billing === "annual" ? "/ yr" : "/ mo"}
                </span>
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-subtle pt-3 text-xs text-ink-3">
              <span>Platform commission</span>
              <span className="font-mono font-medium text-ink-2">0%</span>
            </div>
          </div>
          <Field label="Work email" htmlFor="checkout-email" error={errors.email} required>
            <input
              id="checkout-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              className={inputClass}
              placeholder="you@studio.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
            />
          </Field>
          <Field label="Card number" htmlFor="checkout-card" hint="Test mode" error={errors.card} required>
            <input
              id="checkout-card"
              className={inputClass + " font-mono"}
              placeholder="4242 4242 4242 4242"
              value={card}
              inputMode="numeric"
              autoComplete="cc-number"
              onChange={(e) => {
                setCard(e.target.value.replace(/[^\d ]/g, "").slice(0, 23));
                if (errors.card) setErrors((prev) => ({ ...prev, card: undefined }));
              }}
            />
          </Field>
          <p className="text-xs leading-relaxed text-ink-3">
            Demo checkout only, in USD. Nothing is charged or renewed. The email is stored in your browser and nothing
            is sent.
          </p>
        </div>
      )}
    </Modal>
  );
}
