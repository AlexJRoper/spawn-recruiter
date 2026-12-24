"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Calculator, CheckCircle2, Clock3, Copy, Plus, Trash2 } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Badge, Button, Field, inputClass, selectClass } from "@/components/ui";
import { useSpawn } from "@/lib/store";
import { cn, formatMoney } from "@/lib/utils";

type Tab = "devex" | "quote";
type RateKey = "standard" | "us18" | "legacy";
type QuoteMode = "fixed" | "hourly" | "robux";

interface DevExRate {
  key: RateKey;
  label: string;
  rate: number;
  note: string;
}

const DEVEX_RATES: DevExRate[] = [
  { key: "standard", label: "Standard (2026)", rate: 0.0038, note: "Current default rate for Earned Robux." },
  { key: "us18", label: "U.S. 18+ Designated", rate: 0.0054, note: "Eligible spending from verified U.S. 18+ players." },
  { key: "legacy", label: "Legacy (pre-Sep 2025)", rate: 0.0035, note: "Older Earned Robux acquired before Sep 5, 2025." },
];

const DEVEX_MIN_ROBUX = 30_000;
const MARKETPLACE_NET = 0.7; // 30% Roblox marketplace fee
const PRESETS = [30_000, 100_000, 250_000, 500_000, 1_000_000];

interface Milestone {
  id: string;
  label: string;
  percent: number;
}

function fmtUsd(amount: number) {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

function fmtRobux(amount: number) {
  return Math.round(amount).toLocaleString("en-US");
}

export default function CalculatorClient() {
  const toast = useSpawn((s) => s.toast);

  const [tab, setTab] = useState<Tab>("devex");
  const [rateKey, setRateKey] = useState<RateKey>("standard");
  const [applyTax, setApplyTax] = useState(false);

  // DevEx inputs
  const [direction, setDirection] = useState<"robuxToUsd" | "usdToRobux">("robuxToUsd");
  const [robuxInput, setRobuxInput] = useState("100000");
  const [usdInput, setUsdInput] = useState("380");

  // Project Quote Builder inputs
  const [quoteTitle, setQuoteTitle] = useState("RPG Combat System");
  const [quoteMode, setQuoteMode] = useState<QuoteMode>("fixed");
  const [fixedAmount, setFixedAmount] = useState("2500");
  const [hourlyRate, setHourlyRate] = useState("55");
  const [hours, setHours] = useState("40");
  const [robuxQuote, setRobuxQuote] = useState("650000");
  const [milestones, setMilestones] = useState<Milestone[]>([
    { id: "ms-1", label: "Core prototype & architecture", percent: 30 },
    { id: "ms-2", label: "Main features & combat polish", percent: 50 },
    { id: "ms-3", label: "Testing, bugfixes & handoff", percent: 20 },
  ]);

  const activeRate = DEVEX_RATES.find((r) => r.key === rateKey) ?? DEVEX_RATES[0]!;

  const devexCalc = useMemo(() => {
    const rawRobux = Math.max(0, Number(robuxInput.replace(/,/g, "")) || 0);
    const rawUsd = Math.max(0, Number(usdInput.replace(/,/g, "")) || 0);

    if (direction === "robuxToUsd") {
      const earnedRobux = applyTax ? rawRobux * MARKETPLACE_NET : rawRobux;
      const usd = earnedRobux * activeRate.rate;
      const eligible = earnedRobux >= DEVEX_MIN_ROBUX;
      const progress = Math.min(100, (earnedRobux / DEVEX_MIN_ROBUX) * 100);
      return { grossRobux: rawRobux, earnedRobux, usd, eligible, progress };
    }

    const earnedRobux = activeRate.rate > 0 ? rawUsd / activeRate.rate : 0;
    const grossRobux = applyTax ? earnedRobux / MARKETPLACE_NET : earnedRobux;
    const eligible = earnedRobux >= DEVEX_MIN_ROBUX;
    const progress = Math.min(100, (earnedRobux / DEVEX_MIN_ROBUX) * 100);
    return { grossRobux, earnedRobux, usd: rawUsd, eligible, progress };
  }, [direction, robuxInput, usdInput, applyTax, activeRate]);

  const quoteCalc = useMemo(() => {
    let usdTotal = 0;
    if (quoteMode === "fixed") usdTotal = Math.max(0, Number(fixedAmount) || 0);
    else if (quoteMode === "hourly") usdTotal = Math.max(0, (Number(hourlyRate) || 0) * (Number(hours) || 0));
    else usdTotal = Math.max(0, (Number(robuxQuote) || 0) * activeRate.rate);

    const earnedRobuxNeeded = activeRate.rate > 0 ? usdTotal / activeRate.rate : 0;
    const grossRobuxWithTax = earnedRobuxNeeded / MARKETPLACE_NET;
    const percentSum = milestones.reduce((sum, m) => sum + (Number(m.percent) || 0), 0);
    return { usdTotal, earnedRobuxNeeded, grossRobuxWithTax, percentSum };
  }, [quoteMode, fixedAmount, hourlyRate, hours, robuxQuote, activeRate, milestones]);

  function addMilestone() {
    setMilestones((prev) => [
      ...prev,
      { id: `ms-${Date.now()}`, label: `Milestone ${prev.length + 1}`, percent: 0 },
    ]);
  }

  function updateMilestone(id: string, patch: Partial<Milestone>) {
    setMilestones((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }

  function removeMilestone(id: string) {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
  }

  async function copyDevExSummary() {
    const lines = [
      `Spawn DevEx Estimate (${activeRate.label} — $${activeRate.rate}/R$)`,
      applyTax ? `Gross sales: ${fmtRobux(devexCalc.grossRobux)} R$ → Net earned (after 30% fee): ${fmtRobux(devexCalc.earnedRobux)} R$` : `Earned Robux: ${fmtRobux(devexCalc.earnedRobux)} R$`,
      `Estimated Payout: ${fmtUsd(devexCalc.usd)} USD`,
      devexCalc.eligible ? "Status: Eligible for DevEx (≥ 30,000 R$)" : `Status: Needs ${fmtRobux(DEVEX_MIN_ROBUX - devexCalc.earnedRobux)} more R$ to hit 30,000 minimum`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(lines);
      toast("Estimate copied.", "Ready to paste in Discord or chat.", "success");
    } catch {
      toast("Could not copy", "Clipboard access was blocked by the browser.", "danger");
    }
  }

  async function copyQuoteSummary() {
    const msLines = milestones
      .filter((m) => m.label.trim())
      .map((m) => `  • ${m.label} (${m.percent}%): ${fmtUsd((quoteCalc.usdTotal * (Number(m.percent) || 0)) / 100)}`);
    const lines = [
      `Project Quote: ${quoteTitle.trim() || "Roblox Commission"}`,
      `Mode: ${quoteMode === "hourly" ? `Hourly (${hours}h × ${formatMoney(Number(hourlyRate) || 0)}/hr)` : quoteMode === "robux" ? `Robux (${fmtRobux(Number(robuxQuote) || 0)} R$)` : "Fixed price"}`,
      `Total: ${fmtUsd(quoteCalc.usdTotal)} USD`,
      `DevEx equivalent (${activeRate.label}): ${fmtRobux(quoteCalc.earnedRobuxNeeded)} earned R$ (${fmtRobux(quoteCalc.grossRobuxWithTax)} gross w/ 30% fee)`,
      ...(msLines.length > 0 ? ["Milestones:", ...msLines] : []),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(lines);
      toast("Quote copied.", "Share it in Discord or inside Spawn Messages.", "success");
    } catch {
      toast("Could not copy", "Clipboard access was blocked by the browser.", "danger");
    }
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
            Creator tools
          </>
        }
        title="DevEx & Quote Calculator"
        description="Convert Earned Robux to USD using official 2026 Roblox DevEx rates, or build a shareable project quote with milestones."
        actions={
          <Button variant="primary" onClick={tab === "devex" ? copyDevExSummary : copyQuoteSummary}>
            <Copy size={15} aria-hidden="true" />
            {tab === "devex" ? "Copy estimate" : "Copy quote"}
          </Button>
        }
      />

      {/* Tabs + Rate selector */}
      <div className="flex flex-col gap-3 border-b border-strong pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Calculator mode" className="flex flex-wrap items-center gap-2">
          <button
            role="tab"
            type="button"
            aria-selected={tab === "devex"}
            onClick={() => setTab("devex")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              tab === "devex"
                ? "border-ink bg-ink text-inverse"
                : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
            )}
          >
            <ArrowLeftRight size={15} aria-hidden="true" />
            DevEx converter
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === "quote"}
            onClick={() => setTab("quote")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              tab === "quote"
                ? "border-ink bg-ink text-inverse"
                : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
            )}
          >
            <Calculator size={15} aria-hidden="true" />
            Project quote builder
          </button>
        </div>

        <select
          value={rateKey}
          onChange={(e) => setRateKey(e.target.value as RateKey)}
          aria-label="DevEx rate"
          className={cn(selectClass, "w-full rounded-full sm:w-[260px]")}
        >
          {DEVEX_RATES.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label} — ${r.rate}/R$
            </option>
          ))}
        </select>
      </div>

      {tab === "devex" ? (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="space-y-5 rounded-[20px] border border-strong bg-elevated p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDirection("robuxToUsd")}
                  aria-pressed={direction === "robuxToUsd"}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    direction === "robuxToUsd"
                      ? "border-ink bg-ink text-inverse"
                      : "border-strong bg-surface text-ink-2 hover:text-ink"
                  )}
                >
                  Robux → USD
                </button>
                <button
                  type="button"
                  onClick={() => setDirection("usdToRobux")}
                  aria-pressed={direction === "usdToRobux"}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    direction === "usdToRobux"
                      ? "border-ink bg-ink text-inverse"
                      : "border-strong bg-surface text-ink-2 hover:text-ink"
                  )}
                >
                  USD → Robux
                </button>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-2">
                <input
                  type="checkbox"
                  checked={applyTax}
                  onChange={(e) => setApplyTax(e.target.checked)}
                  className="h-4 w-4 rounded border-strong accent-cobalt"
                />
                Include 30% marketplace fee
              </label>
            </div>

            {direction === "robuxToUsd" ? (
              <div>
                <Field label={applyTax ? "Gross Robux sales" : "Earned Robux"} htmlFor="robux-input">
                  <input
                    id="robux-input"
                    type="number"
                    min={0}
                    step={1000}
                    value={robuxInput}
                    onChange={(e) => setRobuxInput(e.target.value)}
                    className={cn(inputClass, "font-mono text-lg")}
                    placeholder="100000"
                  />
                </Field>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setRobuxInput(String(p))}
                      className="rounded-full border border-subtle bg-surface px-3 py-1 font-mono text-xs text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
                    >
                      {p >= 1_000_000 ? `${p / 1_000_000}M` : `${p / 1_000}K`} R$
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <Field label="Target payout (USD)" htmlFor="usd-input">
                <input
                  id="usd-input"
                  type="number"
                  min={0}
                  step={10}
                  value={usdInput}
                  onChange={(e) => setUsdInput(e.target.value)}
                  className={cn(inputClass, "font-mono text-lg")}
                  placeholder="380"
                />
              </Field>
            )}

            {/* Result highlight */}
            <div className="rounded-[18px] border border-strong bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="label">{direction === "robuxToUsd" ? "Estimated DevEx Payout" : "Robux Needed"}</p>
                <Badge tone={devexCalc.eligible ? "emerald" : "amber"}>
                  {devexCalc.eligible ? (
                    <>
                      <CheckCircle2 size={12} aria-hidden="true" /> Eligible
                    </>
                  ) : (
                    <>
                      <Clock3 size={12} aria-hidden="true" /> Below 30K minimum
                    </>
                  )}
                </Badge>
              </div>
              <p className="font-display mt-2 text-[42px] leading-none text-cobalt sm:text-[52px]">
                {direction === "robuxToUsd" ? fmtUsd(devexCalc.usd) : `${fmtRobux(devexCalc.earnedRobux)} R$`}
              </p>
              <p className="mt-2.5 text-xs text-ink-3">
                {applyTax
                  ? `Gross sales: ${fmtRobux(devexCalc.grossRobux)} R$ · Net earned (after 30% fee): ${fmtRobux(devexCalc.earnedRobux)} R$`
                  : `Calculated at ${activeRate.label} ($${activeRate.rate} per Earned Robux)`}
              </p>

              <div className="mt-4">
                <div className="mb-1 flex justify-between text-[11px] font-medium text-ink-3">
                  <span>30,000 R$ cash-out threshold</span>
                  <span className="font-mono">{Math.round(devexCalc.progress)}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-canvas-deep">
                  <div
                    className={cn("h-full rounded-full transition-all", devexCalc.eligible ? "bg-emerald" : "bg-amber")}
                    style={{ width: `${devexCalc.progress}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Rate comparison sidebar */}
          <aside className="space-y-4">
            <section className="rounded-[20px] border border-strong bg-surface p-5">
              <h2 className="label">Compare all 2026 rates</h2>
              <p className="mt-1 text-xs text-ink-3">
                Same {fmtRobux(devexCalc.earnedRobux)} Earned R$ across every tier:
              </p>
              <ul className="mt-4 space-y-2.5">
                {DEVEX_RATES.map((r) => (
                  <li
                    key={r.key}
                    className={cn(
                      "rounded-[14px] border p-3.5 transition-colors",
                      r.key === rateKey ? "border-cobalt bg-elevated" : "border-subtle bg-elevated/60"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">{r.label}</span>
                      <span className="font-mono text-xs text-ink-3">${r.rate}/R$</span>
                    </div>
                    <p className="font-display mt-1.5 text-[24px] leading-none text-ink">
                      {fmtUsd(devexCalc.earnedRobux * r.rate)}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-3">{r.note}</p>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="space-y-5 rounded-[20px] border border-strong bg-elevated p-5 sm:p-6">
            <Field label="Project title" htmlFor="quote-title">
              <input
                id="quote-title"
                type="text"
                value={quoteTitle}
                onChange={(e) => setQuoteTitle(e.target.value)}
                className={inputClass}
                placeholder="e.g. RPG Combat System"
              />
            </Field>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "fixed", label: "Fixed price (USD)" },
                  { id: "hourly", label: "Hourly (USD)" },
                  { id: "robux", label: "Robux payout" },
                ] as { id: QuoteMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setQuoteMode(m.id)}
                  aria-pressed={quoteMode === m.id}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    quoteMode === m.id
                      ? "border-ink bg-ink text-inverse"
                      : "border-strong bg-surface text-ink-2 hover:text-ink"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {quoteMode === "fixed" && (
              <Field label="Fixed project price (USD)" htmlFor="fixed-amount">
                <input
                  id="fixed-amount"
                  type="number"
                  min={0}
                  step={50}
                  value={fixedAmount}
                  onChange={(e) => setFixedAmount(e.target.value)}
                  className={cn(inputClass, "font-mono")}
                />
              </Field>
            )}

            {quoteMode === "hourly" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Hourly rate (USD)" htmlFor="hourly-rate">
                  <input
                    id="hourly-rate"
                    type="number"
                    min={0}
                    step={5}
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    className={cn(inputClass, "font-mono")}
                  />
                </Field>
                <Field label="Estimated hours" htmlFor="estimated-hours">
                  <input
                    id="estimated-hours"
                    type="number"
                    min={0}
                    step={1}
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className={cn(inputClass, "font-mono")}
                  />
                </Field>
              </div>
            )}

            {quoteMode === "robux" && (
              <Field label="Earned Robux amount" htmlFor="robux-quote">
                <input
                  id="robux-quote"
                  type="number"
                  min={0}
                  step={5000}
                  value={robuxQuote}
                  onChange={(e) => setRobuxQuote(e.target.value)}
                  className={cn(inputClass, "font-mono")}
                />
              </Field>
            )}

            {/* Milestones */}
            <div className="border-t border-subtle pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-ink">Payment milestones</h2>
                  <p className="text-xs text-ink-3">
                    Total allocation:{" "}
                    <span className={cn("font-mono font-semibold", quoteCalc.percentSum === 100 ? "text-emerald" : "text-amber")}>
                      {quoteCalc.percentSum}%
                    </span>
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={addMilestone}>
                  <Plus size={14} aria-hidden="true" />
                  Add milestone
                </Button>
              </div>

              <div className="space-y-2">
                {milestones.map((ms) => (
                  <div key={ms.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <input
                      type="text"
                      value={ms.label}
                      onChange={(e) => updateMilestone(ms.id, { label: e.target.value })}
                      aria-label="Milestone name"
                      className={cn(inputClass, "min-w-0 flex-1")}
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={ms.percent}
                        onChange={(e) => updateMilestone(ms.id, { percent: Math.max(0, Number(e.target.value) || 0) })}
                        aria-label="Milestone percentage"
                        className={cn(inputClass, "w-20 font-mono text-right")}
                      />
                      <span className="text-xs text-ink-3">%</span>
                    </div>
                    <span className="w-24 text-right font-mono text-xs text-ink-2">
                      {fmtUsd((quoteCalc.usdTotal * (Number(ms.percent) || 0)) / 100)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeMilestone(ms.id)}
                      aria-label={`Remove ${ms.label}`}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-ink/[0.06] hover:text-danger"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Quote summary card */}
          <aside className="rounded-[20px] border border-strong bg-surface p-5 lg:self-start">
            <p className="label">Quote summary</p>
            <h3 className="font-display mt-2 text-[24px] leading-tight text-ink">
              {quoteTitle.trim() || "Untitled project"}
            </h3>

            <dl className="mt-5 space-y-3 border-t border-subtle pt-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-3">Total (USD)</dt>
                <dd className="font-display text-[28px] leading-none text-cobalt">{fmtUsd(quoteCalc.usdTotal)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-3">Earned R$ equiv.</dt>
                <dd className="font-mono text-xs text-ink">{fmtRobux(quoteCalc.earnedRobuxNeeded)} R$</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-3">Gross R$ (w/ 30% fee)</dt>
                <dd className="font-mono text-xs text-ink">{fmtRobux(quoteCalc.grossRobuxWithTax)} R$</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-3">DevEx rate</dt>
                <dd className="font-mono text-xs text-ink-2">${activeRate.rate}/R$</dd>
              </div>
            </dl>

            <Button variant="primary" className="mt-6 w-full" onClick={copyQuoteSummary}>
              <Copy size={15} aria-hidden="true" />
              Copy shareable quote
            </Button>
          </aside>
        </div>
      )}
    </AppShell>
  );
}
