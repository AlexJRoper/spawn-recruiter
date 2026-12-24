"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ListChecks, ShieldAlert, X } from "lucide-react";
import { analyzeTextRisk } from "@/lib/trust";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Button, ConfirmDialog, Field, inputClass, selectClass, textareaClass } from "@/components/ui";
import { CONTRACTS } from "@/lib/constants";
import { useSpawn } from "@/lib/store";
import { DEV_ROLES, type ContractType, type DevRole, type PayUnit } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPS = ["Job details", "Budget and timeline", "Requirements"] as const;
const PAY_UNITS: { value: PayUnit; label: string; hint: string }[] = [
  { value: "fixed", label: "Fixed price", hint: "USD for the whole project" },
  { value: "hourly", label: "Hourly rate", hint: "USD per hour" },
  { value: "robux", label: "Robux", hint: "Paid in Robux via group payout" },
];

const FIELD_IDS: Record<string, string> = {
  title: "job-title",
  description: "job-desc",
  payAmount: "job-pay",
  timeline: "job-timeline",
  skills: "job-skills",
  requirements: "job-reqs",
};

const SKILL_SUGGESTIONS: Record<DevRole, string[]> = {
  "Scripter / Luau": ["Luau", "ProfileService", "Combat", "DataStores", "RemoteEvents", "Rojo"],
  Builder: ["Terrain", "Modular Kits", "Lighting", "Streaming", "Environment Art"],
  "UI/UX": ["Figma", "Roact", "Fusion", "UI Animation", "Mobile UX"],
  "3D Modeler": ["Blender", "Stylized", "Weapons", "LODs", "Substance"],
  Animator: ["Moon Animator", "R15 Animation", "Combat", "Locomotion"],
  VFX: ["ParticleEmitters", "Beam FX", "Mobile Optimization", "Lighting"],
};

const STEP_COPY = [
  {
    label: "Step 1 of 3",
    title: "The role, in plain words.",
    body: "A clear title and scope give curators more to match on.",
  },
  {
    label: "Step 2 of 3",
    title: "Budget and timeline.",
    body: "Give a clear number and timeline so curators can match developers who fit.",
  },
  {
    label: "Step 3 of 3",
    title: "Skills and requirements.",
    body: "List the skills and must-haves. Curators rank the shortlist against them.",
  },
];

interface FormState {
  title: string;
  role: DevRole;
  description: string;
  contractType: ContractType;
  payUnit: PayUnit;
  payAmount: string;
  timeline: string;
  skills: string[];
  requirements: string;
}

const INITIAL: FormState = {
  title: "",
  role: "Scripter / Luau",
  description: "",
  contractType: "Commission",
  payUnit: "fixed",
  payAmount: "",
  timeline: "",
  skills: [],
  requirements: "",
};

export default function NewJobClient() {
  const router = useRouter();
  const postJob = useSpawn((s) => s.postJob);
  const role = useSpawn((s) => s.role);
  const setRole = useSpawn((s) => s.setRole);

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [skillInput, setSkillInput] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key as string]) setErrors((e) => ({ ...e, [key as string]: "" }));
  }

  function addSkill(raw: string) {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length === 0) return;
    setForm((f) => ({ ...f, skills: [...new Set([...f.skills, ...parts])].slice(0, 10) }));
    setErrors((e) => ({ ...e, skills: "" }));
    setSkillInput("");
  }

  function focusFirstError(e: Record<string, string>) {
    const key = Object.keys(e).find((k) => e[k]);
    if (!key) return;
    const id = FIELD_IDS[key];
    if (id) window.setTimeout(() => document.getElementById(id)?.focus(), 0);
  }

  function validateStep(index: number): boolean {
    const e: Record<string, string> = {};
    if (index === 0) {
      if (form.title.trim().length < 8) e.title = "Use at least 8 characters. Example: Senior Luau Scripter: Combat System.";
      if (form.description.trim().length < 40) e.description = "Write at least 40 characters so curators can match the job.";
    }
    if (index === 1) {
      const amount = Number(form.payAmount);
      if (!form.payAmount.trim() || !Number.isFinite(amount) || amount <= 0) e.payAmount = "Enter a budget greater than 0.";
      else if (form.payUnit !== "robux" && amount > 500_000) e.payAmount = "That budget looks too high. Check the currency.";
      else if (form.payUnit === "robux" && amount < 100) e.payAmount = "Enter at least 100 Robux.";
      else if (form.payUnit === "hourly" && amount > 1000) e.payAmount = "Hourly rates above $1,000 are not accepted.";
      if (form.timeline.trim().length < 3) e.timeline = "Add a timeline. Example: 4 weeks, starting next Monday.";
    }
    if (index === 2) {
      if (form.skills.length === 0) e.skills = "Add at least one skill so the shortlist matches correctly.";
      const lines = form.requirements.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) e.requirements = "Add at least one requirement (one per line).";
    }
    setErrors(e);
    if (Object.keys(e).length > 0) focusFirstError(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(2, s + 1));
  }

  function submit() {
    if (!validateStep(2)) return;
    const lines = form.requirements.split("\n").map((l) => l.trim()).filter(Boolean);
    const result = postJob({
      title: form.title,
      role: form.role,
      description: form.description,
      payUnit: form.payUnit,
      payAmount: Math.round(Number(form.payAmount)),
      contractType: form.contractType,
      skills: form.skills,
      requirements: lines,
      timeline: form.timeline,
    });
    if (result) router.push(`/shortlists?sl=${result.shortlist.id}`);
  }

  const dirty =
    form.title.trim() !== "" ||
    form.description.trim() !== "" ||
    form.payAmount.trim() !== "" ||
    form.timeline.trim() !== "" ||
    form.skills.length > 0 ||
    form.requirements.trim() !== "";

  function cancel() {
    if (dirty) {
      setConfirmDiscard(true);
      return;
    }
    router.push("/jobs");
  }

  function onRadioKeyDown(e: React.KeyboardEvent<HTMLDivElement>, index: number) {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") nextIndex = (index + 1) % PAY_UNITS.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") nextIndex = (index - 1 + PAY_UNITS.length) % PAY_UNITS.length;
    if (nextIndex === null) return;
    e.preventDefault();
    const nextUnit = PAY_UNITS[nextIndex]!;
    set("payUnit", nextUnit.value);
    setErrors((er) => ({ ...er, payAmount: "" }));
    radioRefs.current[nextIndex]?.focus();
  }

  const unitLabel = form.payUnit === "robux" ? "Robux" : form.payUnit === "hourly" ? "USD per hour" : "USD total";
  const payPreview =
    form.payAmount && Number(form.payAmount) > 0
      ? form.payUnit === "robux"
        ? `${Number(form.payAmount).toLocaleString("en-US")} Robux`
        : form.payUnit === "hourly"
          ? `$${Number(form.payAmount).toLocaleString("en-US")}/hr`
          : `$${Number(form.payAmount).toLocaleString("en-US")} fixed`
      : "Not set";

  return (
    <AppShell>
      <div className="mb-4">
        <Link
          href="/jobs"
          className="-mx-1.5 inline-flex items-center gap-1.5 rounded-[10px] px-1.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
        >
          <ArrowLeft size={14} aria-hidden="true" /> Back to jobs
        </Link>
      </div>
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
            Northstar Games · Studio Pro
          </>
        }
        title="Post a studio job"
        description="Three short steps. When you post, the job goes live on the job board and a ranked shortlist appears on Shortlists."
      />

      {role !== "studio" ? (
        <div className="rounded-[18px] border border-strong bg-surface p-6 sm:p-8">
          <p className="label">Studio action</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink">Posting a job is a Studio action.</h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-2">
            You are in {role === "developer" ? "Developer" : "Curator"} view. Switch to Studio view to post a job and
            generate a ranked shortlist.
          </p>
          <Button variant="primary" className="mt-5" onClick={() => setRole("studio")}>
            Switch to Studio view
          </Button>
        </div>
      ) : (
        <>
          {/* Steps */}
          <ol className="mb-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3 2xl:gap-4" aria-label="Progress">
            {STEPS.map((label, i) => {
              const state = i === step ? "current" : i < step ? "done" : "todo";
              return (
                <li key={label}>
                  <button
                    onClick={() => {
                      if (i < step) setStep(i);
                      else if (i > step && validateStep(i - 1)) setStep(i);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-[16px] border px-4 py-3.5 text-left transition-all",
                      state === "current" && "border-ink bg-ink text-inverse",
                      state === "done" && "border-strong bg-elevated hover:border-ink/30",
                      state === "todo" && "border-subtle bg-surface/50"
                    )}
                    aria-current={state === "current" ? "step" : undefined}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold",
                        state === "current" && "bg-lime text-onbright",
                        state === "done" && "bg-emerald text-inverse",
                        state === "todo" && "border border-subtle bg-elevated text-ink-3"
                      )}
                    >
                      {state === "done" ? <Check size={14} strokeWidth={2.75} aria-hidden="true" /> : i + 1}
                    </span>
                    <span
                      className={cn(
                        "text-sm font-semibold leading-snug",
                        state === "current" ? "text-inverse" : state === "todo" ? "text-ink-3" : "text-ink"
                      )}
                    >
                      {label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_420px] 2xl:gap-8">
            <div className="min-w-0 rounded-[22px] border border-strong bg-elevated p-5 sm:p-7 2xl:p-9">
              <div className="mb-6 border-b border-subtle pb-5">
                <p className="label text-cobalt">{STEP_COPY[step]!.label}</p>
                <h2 className="mt-2 font-display text-[30px] leading-[1.04] text-ink sm:text-[36px] 2xl:text-[42px]">
                  {STEP_COPY[step]!.title}
                </h2>
                <p className="mt-1.5 text-sm text-ink-2">{STEP_COPY[step]!.body}</p>
              </div>

              {step === 0 && (
                <div className="space-y-5">
                  <Field label="Job title" htmlFor="job-title" hint={`${form.title.trim().length}/90`} error={errors.title} required>
                    <input
                      id="job-title"
                      className={inputClass}
                      maxLength={90}
                      placeholder="e.g. Senior Luau Scripter: RPG Combat System"
                      value={form.title}
                      onChange={(e) => set("title", e.target.value)}
                    />
                  </Field>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Primary role" htmlFor="job-role">
                      <select
                        id="job-role"
                        className={selectClass}
                        value={form.role}
                        onChange={(e) => set("role", e.target.value as DevRole)}
                      >
                        {DEV_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Contract type" htmlFor="job-contract">
                      <select
                        id="job-contract"
                        className={selectClass}
                        value={form.contractType}
                        onChange={(e) => set("contractType", e.target.value as ContractType)}
                      >
                        {CONTRACTS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <Field
                    label="Job description"
                    htmlFor="job-desc"
                    hint={`${form.description.trim().length} chars`}
                    error={errors.description}
                    required
                  >
                    <textarea
                      id="job-desc"
                      className={textareaClass}
                      rows={6}
                      placeholder="What will this person own? What does the codebase or art pipeline look like? What does success look like in week one?"
                      value={form.description}
                      onChange={(e) => set("description", e.target.value)}
                    />
                  </Field>
                  {(() => {
                    const risk = analyzeTextRisk(`${form.title}\n${form.description}`);
                    if (risk.flags.length === 0) return null;
                    return (
                      <div className="rounded-[12px] border border-amber/30 bg-amber/[0.08] p-3.5 text-xs">
                        <p className="flex items-center gap-1.5 font-semibold text-amber">
                          <ShieldAlert size={14} aria-hidden="true" />
                          Safety check: {risk.flags.length} {risk.flags.length === 1 ? "warning" : "warnings"} found (Risk {risk.score}/100)
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-ink-2">
                          {risk.flags.map((f) => (
                            <li key={f.id}>
                              <strong className="font-semibold text-ink">{f.label}:</strong> {f.reason}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })()}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <p className="mb-2 text-sm font-medium text-ink" id="pay-unit-label">
                      How do you want to pay?
                    </p>
                    <div
                      className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                      role="radiogroup"
                      aria-labelledby="pay-unit-label"
                      onKeyDown={(e) => {
                        const idx = PAY_UNITS.findIndex((u) => u.value === form.payUnit);
                        if (idx >= 0) onRadioKeyDown(e, idx);
                      }}
                    >
                      {PAY_UNITS.map((u, i) => {
                        const checked = form.payUnit === u.value;
                        return (
                          <button
                            key={u.value}
                            ref={(el) => {
                              radioRefs.current[i] = el;
                            }}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            tabIndex={checked ? 0 : -1}
                            onClick={() => {
                              set("payUnit", u.value);
                              setErrors((e) => ({ ...e, payAmount: "" }));
                            }}
                            className={cn(
                              "rounded-[14px] border p-3.5 text-left transition-all",
                              checked
                                ? "border-ink bg-cobalt-soft"
                                : "border-strong bg-elevated hover:border-ink/40"
                            )}
                          >
                            <span className="flex items-center justify-between gap-2">
                              <span className={cn("text-sm font-semibold", checked ? "text-ink" : "text-ink-2")}>
                                {u.label}
                              </span>
                              <span
                                className={cn(
                                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                                  checked ? "border-cobalt bg-cobalt" : "border-strong bg-elevated"
                                )}
                                aria-hidden="true"
                              >
                                {checked && <span className="h-1.5 w-1.5 rounded-full bg-inverse" />}
                              </span>
                            </span>
                            <span className="mt-1 block text-xs text-ink-3">{u.hint}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label={`Budget (${unitLabel})`} htmlFor="job-pay" error={errors.payAmount} required>
                      <input
                        id="job-pay"
                        className={inputClass + " font-mono"}
                        inputMode="numeric"
                        placeholder={form.payUnit === "robux" ? "150000" : form.payUnit === "hourly" ? "45" : "6500"}
                        value={form.payAmount}
                        onChange={(e) => set("payAmount", e.target.value.replace(/[^\d]/g, "").slice(0, 9))}
                      />
                    </Field>
                    <Field label="Timeline" htmlFor="job-timeline" error={errors.timeline} required>
                      <input
                        id="job-timeline"
                        className={inputClass}
                        placeholder="e.g. 6 weeks, start within 2 weeks"
                        value={form.timeline}
                        onChange={(e) => set("timeline", e.target.value)}
                      />
                    </Field>
                  </div>
                  <p className="rounded-[14px] border border-subtle bg-surface px-4 py-3.5 text-xs leading-relaxed text-ink-2">
                    Spawn charges <span className="font-semibold text-ink">0% commission</span> on this hire. You pay the
                    developer directly.
                  </p>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <Field label="Skills" htmlFor="job-skills" hint="Press Enter or comma to add" error={errors.skills} required>
                    <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-[12px] border border-field bg-input p-2 transition-colors focus-within:border-cobalt focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-cobalt">
                      {form.skills.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => set("skills", form.skills.filter((x) => x !== s))}
                          className="inline-flex items-center gap-1.5 rounded-full border border-strong bg-elevated px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-danger hover:text-danger"
                          aria-label={`Remove ${s}`}
                        >
                          {s}
                          <X size={12} aria-hidden="true" />
                        </button>
                      ))}
                      <input
                        id="job-skills"
                        value={skillInput}
                        aria-invalid={errors.skills ? true : undefined}
                        aria-describedby={errors.skills ? "job-skills-error" : undefined}
                        onChange={(e) => {
                          if (e.target.value.endsWith(",")) addSkill(e.target.value);
                          else setSkillInput(e.target.value);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSkill(skillInput);
                          } else if (e.key === "Backspace" && !skillInput && form.skills.length > 0) {
                            set("skills", form.skills.slice(0, -1));
                          }
                        }}
                        onBlur={() => addSkill(skillInput)}
                        placeholder={form.skills.length === 0 ? "Luau, ProfileService, Combat" : "Add another skill"}
                        className="min-h-11 min-w-[140px] flex-1 border-0 bg-transparent px-1.5 text-control text-ink placeholder:text-ink-3 focus-visible:outline-none sm:text-sm"
                      />
                    </div>
                  </Field>
                  <div>
                    <p className="mb-2 font-mono text-xs uppercase tracking-[0.06em] text-ink-3">
                      Suggested for {form.role}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SKILL_SUGGESTIONS[form.role]
                        .filter((s) => !form.skills.includes(s))
                        .map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => addSkill(s)}
                            className="rounded-full border border-strong bg-elevated px-3 py-1 text-xs font-medium text-ink-2 transition-colors hover:border-cobalt hover:text-cobalt"
                          >
                            + {s}
                          </button>
                        ))}
                    </div>
                  </div>
                  <Field label="Requirements" htmlFor="job-reqs" hint="One per line" error={errors.requirements} required>
                    <textarea
                      id="job-reqs"
                      className={textareaClass}
                      rows={5}
                      placeholder={"5+ years writing Luau for live Roblox games\nShipped at least one system to launch\nPortfolio with playable games"}
                      value={form.requirements}
                      onChange={(e) => set("requirements", e.target.value)}
                    />
                  </Field>
                </div>
              )}

              <div className="mt-7 flex items-center justify-between gap-2 border-t border-strong pt-5">
                <Button variant="ghost" onClick={() => (step === 0 ? cancel() : setStep((s) => s - 1))}>
                  <ArrowLeft size={14} aria-hidden="true" /> {step === 0 ? "Cancel" : "Back"}
                </Button>
                {step < 2 ? (
                  <Button variant="primary" onClick={next}>
                    Continue <ArrowRight size={14} aria-hidden="true" />
                  </Button>
                ) : (
                  <Button variant="primary" onClick={submit}>
                    Post job and build shortlist
                  </Button>
                )}
              </div>
            </div>

            {/* Live preview as an ink poster */}
            <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
              <div className="focus-on-dark overflow-hidden rounded-[22px] border border-feature-border bg-feature text-ondark 2xl:rounded-[24px]">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5 2xl:px-6 2xl:py-4">
                  <p className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.09em] text-lime">
                    <ListChecks size={14} aria-hidden="true" /> Live preview
                  </p>
                  <span className="rounded-full border border-white/20 px-2 py-0.5 font-mono text-xs text-ondark-2">
                    Draft
                  </span>
                </div>
                <div className="p-5 2xl:p-6">
                  <p className="font-mono text-xs uppercase tracking-[0.08em] text-ondark-3">
                    Northstar Games · {form.contractType}
                  </p>
                  <h3 className="mt-2.5 font-display text-[30px] leading-[1.06] text-ondark 2xl:text-[34px]">
                    {form.title.trim() || "Untitled job"}
                  </h3>
                  <p className="mt-5 font-display text-[40px] leading-none text-lime 2xl:text-[46px]">
                    {payPreview}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <span className="rounded-full border border-white/20 px-2.5 py-1 text-xs text-ondark-2">
                      {form.role}
                    </span>
                    {form.skills.map((s) => (
                      <span key={s} className="rounded-full border border-white/15 px-2.5 py-1 text-xs text-ondark-2">
                        {s}
                      </span>
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-ondark-2">
                    {form.description.trim() ||
                      "Your description appears here. Curators use it to match and rank developers."}
                  </p>
                  <div className="mt-5 flex items-start justify-between gap-3 border-t border-white/10 pt-4 text-xs">
                    <span className="font-mono uppercase tracking-[0.06em] text-ondark-3">Timeline</span>
                    <span className="text-right font-medium text-ondark">{form.timeline.trim() || "Not set yet"}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-[18px] border border-strong bg-surface p-5 sm:p-6 2xl:p-7">
                <p className="font-display text-[24px] leading-tight text-ink 2xl:text-[28px]">What happens on submit</p>
                <ol className="mt-3 space-y-3">
                  {[
                    "The job appears at the top of the job board.",
                    "Curators rank the five best matches with fit scores and notes.",
                    "The shortlist opens with invite and chat actions ready.",
                  ].map((line, i) => (
                    <li key={line} className="flex gap-2.5 text-xs leading-relaxed text-ink-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-feature-border bg-feature font-mono text-[11px] font-semibold text-lime">
                        {i + 1}
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </aside>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmDiscard}
        title="Discard this draft?"
        description="Your job draft has not been posted and will be lost."
        confirmLabel="Discard draft"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setConfirmDiscard(false);
          router.push("/jobs");
        }}
        onCancel={() => setConfirmDiscard(false)}
      />
    </AppShell>
  );
}
