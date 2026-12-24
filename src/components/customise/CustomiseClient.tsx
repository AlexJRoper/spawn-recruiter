"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, RotateCcw, Search, Sparkles } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Avatar, Badge, Button, Chip, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  FONT_PAIRINGS,
  PALETTES,
  PALETTE_GROUPS,
  applyCustomisation,
  customisationCss,
  getContrastReport,
  getFontPairing,
  getPalette,
  paletteAccent,
  paletteSurface,
  readStoredSelection,
  resetCustomisation,
  syncCustomisationFromStorage,
  CUSTOMISE_EVENT,
  CUSTOMISE_KEY,
  CUSTOMISE_TOKENS_KEY,
  type AppliedCustomisation,
  type FontPairing,
  type Palette,
  type Selection,
} from "@/lib/customise";

type ModeFilter = "all" | "picks" | "dark" | "light";

const MODE_FILTERS: { id: ModeFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "picks", label: "Your picks" },
  { id: "dark", label: "Dark" },
  { id: "light", label: "Light" },
];

function swatchesFor(palette: Palette): { label: string; hex: string }[] {
  return [
    { label: "Background", hex: palette.bg },
    { label: "Surface", hex: paletteSurface(palette) },
    { label: "Text", hex: palette.text },
    { label: "Primary", hex: palette.primary },
    { label: "Accent", hex: paletteAccent(palette) },
  ];
}

function FontCard({
  font,
  active,
  onSelect,
}: {
  font: FontPairing;
  active: boolean;
  onSelect: (font: FontPairing) => void;
}) {
  const tagLabel =
    font.tag === "default"
      ? "Spawn default"
      : font.system
        ? "System"
        : font.tag === "your-pick"
          ? "Your fonts"
          : "Researched";
  return (
    <button
      type="button"
      onClick={() => onSelect(font)}
      aria-pressed={active}
      className={cn(
        "group flex h-full flex-col rounded-[18px] border bg-elevated p-4 text-left transition-all hover:-translate-y-0.5 hover:border-ink/30",
        active ? "border-cobalt ring-2 ring-cobalt/25" : "border-strong"
      )}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="font-display text-xl leading-tight text-ink">{font.name}</span>
        {active ? (
          <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cobalt text-on-accent">
            <Check size={13} aria-hidden="true" />
          </span>
        ) : (
          <span
            className={cn(
              "mt-0.5 shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
              font.tag === "your-pick"
                ? "border-cobalt/30 bg-cobalt-soft text-cobalt"
                : font.tag === "default"
                  ? "border-emerald/25 bg-emerald/10 text-emerald"
                  : "border-subtle bg-surface text-ink-3"
            )}
          >
            {tagLabel}
          </span>
        )}
      </span>
      <span className="mt-2 block text-xs leading-relaxed text-ink-2">{font.note}</span>
      <span className="mt-auto block pt-3 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
        Heading {font.display} {font.displayWeight} · Body {font.body}
      </span>
    </button>
  );
}

export function CustomiseClient() {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [applied, setApplied] = useState<AppliedCustomisation | null>(null);
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [groupFilter, setGroupFilter] = useState<string>("All");
  const [paletteQuery, setPaletteQuery] = useState("");
  const [fontQuery, setFontQuery] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const sync = () => {
      setSelection(readStoredSelection());
      setApplied(syncCustomisationFromStorage());
    };
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === CUSTOMISE_KEY || event.key === CUSTOMISE_TOKENS_KEY) sync();
    };
    window.addEventListener(CUSTOMISE_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CUSTOMISE_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const selectedPalette = getPalette(selection?.paletteId);
  const selectedFont = getFontPairing(selection?.fontId);
  const contrast = selectedPalette ? getContrastReport(selectedPalette) : null;

  const filteredPalettes = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    return PALETTES.filter((palette) => {
      if (modeFilter === "picks" && palette.group !== "Your picks") return false;
      if (modeFilter === "dark" && palette.mode !== "dark") return false;
      if (modeFilter === "light" && palette.mode !== "light") return false;
      if (groupFilter !== "All" && palette.group !== groupFilter) return false;
      if (q && !`${palette.name} ${palette.group} ${palette.source}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [groupFilter, modeFilter, paletteQuery]);

  const filteredFonts = useMemo(() => {
    const q = fontQuery.trim().toLowerCase();
    if (!q) return FONT_PAIRINGS;
    return FONT_PAIRINGS.filter((font) =>
      `${font.name} ${font.display} ${font.body} ${font.note} ${font.tag}`.toLowerCase().includes(q)
    );
  }, [fontQuery]);

  function choosePalette(palette: Palette) {
    const next = { paletteId: palette.id, fontId: palette.fontId };
    const result = applyCustomisation(next);
    setSelection(result?.selected ?? next);
    setApplied(result);
    setCopied(false);
  }

  function chooseFont(font: FontPairing) {
    // Fonts always preview on a palette. If none is chosen yet, start with the
    // top-pick Sunny Yellow so the change is visible immediately.
    const paletteId = selection?.paletteId ?? PALETTES[0].id;
    const next = { paletteId, fontId: font.id };
    const result = applyCustomisation(next);
    setSelection(result?.selected ?? next);
    setApplied(result);
    setCopied(false);
  }

  function handleReset() {
    resetCustomisation();
    setSelection(null);
    setApplied(null);
    setCopied(false);
  }

  async function handleCopyCss() {
    if (!applied) return;
    try {
      await navigator.clipboard.writeText(customisationCss(applied));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  const previewPalette = selectedPalette ?? getPalette("user-sunny-yellow") ?? PALETTES[0];
  const previewSwatches = swatchesFor(previewPalette);
  const applePalette = getPalette("skin-apple-glass");
  const appleActive = !!applePalette && selection?.paletteId === applePalette.id;

  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />
      <main id="main" className="shell py-10 sm:py-14">
        {/* Intro + current selection */}
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-cobalt">
              <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
              Dev tool · local to this browser
            </p>
            <h1 className="mt-3 font-display text-4xl leading-[1.02] sm:text-5xl">Customisation menu.</h1>
            <p className="mt-4 max-w-2xl text-base text-ink-2">
              Preview {PALETTES.length} palettes, {FONT_PAIRINGS.length} font pairings and one full Apple-style skin live on
              the real Spawn UI. Your team picks are at the top, followed by the Apple Glass skin, 50 researched colour
              systems and pairings from Google Fonts.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Chip>
                <Sparkles size={12} aria-hidden="true" /> {PALETTES.length} palettes
              </Chip>
              <Chip>{FONT_PAIRINGS.length} font pairings</Chip>
              <Chip>Apple Glass dev skin</Chip>
              <Chip>Default Spawn look stays untouched</Chip>
            </div>
          </div>

          <div className="rounded-[20px] border border-strong bg-surface p-4 shadow-[var(--shadow-soft)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label">Current preview</p>
                <p className="mt-1.5 font-display text-2xl leading-tight text-ink">
                  {selectedPalette ? selectedPalette.name : "Spawn default"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-2">
                  {selectedPalette && selectedFont
                    ? `${selectedPalette.group} · ${selectedPalette.mode} · ${selectedFont.name}`
                    : "No customisation saved. Choose a palette or font pairing to try it live."}
                </p>
              </div>
              {contrast && (
                <Badge tone={contrast.passes ? "emerald" : "amber"} className="shrink-0">
                  {contrast.passes ? "WCAG AA" : "Check contrast"}
                </Badge>
              )}
            </div>
            {contrast && (
              <p className="mt-3 font-mono text-[11px] text-ink-3">
                Text {contrast.textOnBg.toFixed(2)}:1 · Primary {contrast.primaryOnBg.toFixed(2)}:1 · Button label{" "}
                {contrast.onPrimary.toFixed(2)}:1
              </p>
            )}
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button variant="secondary" size="sm" onClick={() => void handleCopyCss()} disabled={!applied} className="flex-1">
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? "Copied CSS" : "Copy CSS variables"}
              </Button>
              <Button variant="ghost" size="sm" onClick={handleReset} disabled={!applied && !selection} className="flex-1">
                <RotateCcw size={14} aria-hidden="true" />
                Reset to Spawn default
              </Button>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
              Every click saves to <span className="font-mono">localStorage</span> for this browser only. Use Reset, or
              toggle light/dark in the header, to clear it.
            </p>
          </div>
        </div>

        {/* Dev skins */}
        {applePalette && (
          <section aria-labelledby="skins-heading" className="mt-10">
            <div className="grid gap-4 lg:grid-cols-[0.82fr_1.18fr] lg:items-stretch">
              <div className="flex flex-col justify-center rounded-[24px] border border-strong bg-surface p-6 shadow-[var(--shadow-soft)] sm:p-8">
                <p className="label">Dev skin · one click</p>
                <h2 id="skins-heading" className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
                  Apple Glass.
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-2">
                  A complete Apple-style skin for the whole site. A 44px frosted nav, SF Pro type scale, 56px weight-600
                  headlines, blue pill buttons with liquid-glass highlights, clear glass secondary buttons and white
                  space. It uses no Apple logo, images or fonts.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Chip>Liquid-glass buttons</Chip>
                  <Chip>Frosted 44px nav</Chip>
                  <Chip>SF Pro scale</Chip>
                </div>
                <div className="mt-5">
                  <Button
                    variant={appleActive ? "secondary" : "accent"}
                    onClick={() => choosePalette(applePalette)}
                  >
                    {appleActive ? <Check size={14} aria-hidden="true" /> : <Sparkles size={14} aria-hidden="true" />}
                    {appleActive ? "Apple Glass is on" : "Apply Apple style"}
                  </Button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => choosePalette(applePalette)}
                aria-pressed={appleActive}
                aria-label="Apply Apple Glass skin"
                className={cn(
                  "group relative flex min-h-[280px] flex-col overflow-hidden rounded-[24px] border p-5 text-left transition-all hover:-translate-y-0.5 sm:p-6",
                  appleActive ? "border-cobalt ring-2 ring-cobalt/25" : "border-strong"
                )}
                style={{
                  background:
                    "radial-gradient(520px 260px at 18% 0%, rgba(0,113,227,0.24), transparent 65%), radial-gradient(460px 240px at 88% 12%, rgba(175,82,222,0.18), transparent 68%), linear-gradient(160deg, #fbfbfd 0%, #eef3fb 100%)",
                  color: "#1d1d1f",
                }}
              >
                <span className="absolute right-4 top-4 z-10 rounded-full border border-white/80 bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-[#1d1d1f]/70 backdrop-blur-xl">
                  {appleActive ? "On" : "Preview"}
                </span>
                <span aria-hidden="true" className="flex flex-1 flex-col">
                  <span className="mr-14 flex items-center justify-between gap-3 rounded-[14px] border border-white/70 bg-[#fafafc]/80 px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_24px_rgba(0,0,0,0.06)] backdrop-blur-xl">
                    <span className="text-[12px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">Spawn</span>
                    <span className="hidden gap-3 text-[10px] text-[#1d1d1f]/70 sm:flex">
                      <span>Developers</span>
                      <span>Jobs</span>
                      <span>Pricing</span>
                    </span>
                    <span
                      className="rounded-full border border-white/40 px-2.5 py-1 text-[10px] font-normal text-white"
                      style={{
                        background:
                          "radial-gradient(120% 160% at 12% 0%, rgba(255,255,255,0.5), rgba(255,255,255,0) 50%), linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0) 58%), #0071e3",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55), 0 2px 8px rgba(0,113,227,0.25)",
                      }}
                    >
                      Post a job
                    </span>
                  </span>
                  <span className="mt-6 block font-display text-3xl font-semibold leading-[1.07] tracking-[-0.005em] sm:text-[40px]">
                    Spawn, reimagined.
                  </span>
                  <span className="mt-2 block max-w-md text-[15px] leading-[1.47] tracking-[-0.02em] text-[#6e6e73]">
                    Big type, liquid glass and calm space. The whole site picks up the skin.
                  </span>
                  <span className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full border border-white/35 px-3.5 py-1.5 text-[11px] font-normal text-white"
                      style={{
                        background:
                          "radial-gradient(120% 160% at 12% 0%, rgba(255,255,255,0.55), rgba(255,255,255,0) 48%), linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0) 58%), #0071e3",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -1px 0 rgba(0,0,0,0.1), 0 2px 8px rgba(0,113,227,0.24)",
                      }}
                    >
                      Post a brief
                    </span>
                    <span
                      className="rounded-full border border-white/90 px-3.5 py-1.5 text-[11px] font-normal text-[#0066cc]"
                      style={{
                        background:
                          "radial-gradient(120% 170% at 10% 0%, rgba(255,255,255,0.98), rgba(255,255,255,0) 52%), linear-gradient(135deg, rgba(255,255,255,0.78), rgba(255,255,255,0.3) 55%, rgba(255,255,255,0.62))",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,1), inset 0 -1px 0 rgba(0,0,0,0.05), 0 4px 16px rgba(0,0,0,0.1)",
                        backdropFilter: "blur(20px) saturate(180%)",
                      }}
                    >
                      Browse developers
                    </span>
                  </span>
                  <span className="mt-4 grid gap-3 sm:grid-cols-2">
                    <span className="block rounded-[18px] border border-white/80 bg-white/60 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-[#1d1d1f]/45">
                        Liquid glass
                      </span>
                      <span className="mt-1 block text-sm font-semibold">Translucent panels</span>
                    </span>
                    <span className="block rounded-[18px] border border-white/80 bg-white/60 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-[#1d1d1f]/45">
                        System type
                      </span>
                      <span className="mt-1 block text-sm font-semibold">SF Pro on Apple devices</span>
                    </span>
                  </span>
                </span>
              </button>
            </div>
          </section>
        )}

        {/* Live preview */}
        <section aria-label="Live preview" className="mt-10 rounded-[24px] border border-strong bg-surface p-2 shadow-[var(--shadow-float)]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
            <p className="label inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald" aria-hidden="true" />
              Live preview on real components
            </p>
            <p className="font-mono text-[11px] text-ink-3">
              {previewPalette.name} · {selectedFont ? selectedFont.name : "Manrope (Spawn default)"}
            </p>
          </div>
          <div className="grid overflow-hidden rounded-[18px] border border-subtle bg-canvas lg:grid-cols-[1.12fr_0.88fr]">
            <div className="p-6 sm:p-8">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-cobalt">
                <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
                Roblox hiring
              </p>
              <h2 className="mt-4 max-w-xl font-display text-4xl leading-[1.02] text-ink sm:text-5xl">
                Hire Roblox developers faster.
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-2">
                Post one brief. Meet five vetted scripters, builders and designers ranked against it within 48 hours.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Button variant="accent">Post a brief</Button>
                <Button variant="secondary">Browse developers</Button>
                <button type="button" className="text-sm font-semibold text-link underline underline-offset-4">
                  See pricing
                </button>
              </div>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-ink-2">Search role or skill</span>
                  <input
                    readOnly
                    value="Lua scripter"
                    aria-label="Sample search input"
                    className={inputClass}
                  />
                </label>
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-ink-2">Status and role chips</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="emerald">Verified</Badge>
                    <span className="rounded-full border border-subtle bg-elevated px-2.5 py-1 text-xs font-medium text-ink-2">
                      Scripter
                    </span>
                    <span className="rounded-full border border-subtle bg-elevated px-2.5 py-1 text-xs font-medium text-ink-2">
                      Builder
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <Chip>Luau</Chip>
                <Chip>Roblox Studio</Chip>
                <Chip>UI systems</Chip>
              </div>
            </div>

            <div className="border-t border-subtle bg-surface/70 p-6 lg:border-l lg:border-t-0">
              <div className="rounded-[18px] border border-strong bg-elevated p-5 shadow-[var(--shadow-soft)]">
                <div className="flex items-center gap-3">
                  <Avatar name="Maya Chen" size={44} online />
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg leading-tight text-ink">Maya Chen</p>
                    <p className="truncate text-xs text-ink-3">Scripter · 4 yrs · @mayabuilds</p>
                  </div>
                  <Badge tone="emerald" className="ml-auto shrink-0">
                    Verified
                  </Badge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 border-y border-subtle py-3 text-center">
                  <div>
                    <p className="font-mono text-sm font-semibold text-ink">$70/hr</p>
                    <p className="text-[11px] text-ink-3">Rate</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-ink">4.9</p>
                    <p className="text-[11px] text-ink-3">Rating</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-ink">12</p>
                    <p className="text-[11px] text-ink-3">Shipped</p>
                  </div>
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <div className="h-full w-[72%] rounded-full bg-cobalt" />
                </div>
                <p className="mt-2 text-xs text-ink-2">72% match for your Lua brief</p>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-link">View profile</span>
                  <Button size="sm" variant="primary">
                    Invite
                  </Button>
                </div>
              </div>
              <div className="mt-4">
                <p className="label">Palette roles</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {previewSwatches.map((swatch) => (
                    <span
                      key={swatch.label}
                      title={`${swatch.label} ${swatch.hex}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-elevated py-1 pl-1 pr-2 text-[11px] text-ink-2"
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-strong"
                        style={{ background: swatch.hex }}
                        aria-hidden="true"
                      />
                      {swatch.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Palettes */}
        <section id="palettes" aria-labelledby="palettes-heading" className="mt-14">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="label">Step 1 · Colour</p>
              <h2 id="palettes-heading" className="mt-1 font-display text-3xl leading-tight text-ink sm:text-4xl">
                Pick a palette.
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
                Each card applies the palette live and pairs it with a suggested font. You can change the font below.
                Your 8 supplied palettes are first; the Apple skin and the 50 research palettes follow, grouped by use.
              </p>
            </div>
            <p className="text-xs font-medium text-ink-3">
              Showing {filteredPalettes.length} of {PALETTES.length}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 rounded-[18px] border border-subtle bg-surface p-3 sm:p-4 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
              <input
                type="search"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Search palettes by name or group..."
                aria-label="Search palettes"
                className={cn(inputClass, "pl-9")}
              />
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter palettes by mode">
              {MODE_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setModeFilter(filter.id)}
                  aria-pressed={modeFilter === filter.id}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    modeFilter === filter.id
                      ? "border-ink bg-ink text-inverse"
                      : "border-strong bg-elevated text-ink-2 hover:text-ink"
                  )}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-ink-2">
              <span className="sr-only">Filter by group</span>
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                aria-label="Filter palettes by group"
                className={cn(inputClass, "min-w-[170px] py-1.5 text-xs")}
              >
                <option value="All">All groups</option>
                {PALETTE_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {filteredPalettes.length === 0 ? (
            <p className="mt-6 rounded-[18px] border border-dashed border-strong bg-surface p-8 text-center text-sm text-ink-2">
              No palettes match those filters.
            </p>
          ) : (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredPalettes.map((palette) => {
                const active = selection?.paletteId === palette.id;
                const report = getContrastReport(palette);
                const swatches = swatchesFor(palette);
                return (
                  <button
                    key={palette.id}
                    type="button"
                    onClick={() => choosePalette(palette)}
                    aria-pressed={active}
                    className={cn(
                      "group flex flex-col rounded-[18px] border bg-elevated p-4 text-left transition-all hover:-translate-y-0.5 hover:border-ink/30",
                      active ? "border-cobalt ring-2 ring-cobalt/25" : "border-strong"
                    )}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span>
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold leading-tight text-ink">{palette.name}</span>
                          {palette.topPick && (
                            <span className="rounded-full border border-cobalt/30 bg-cobalt-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-cobalt">
                              Top pick
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block text-xs text-ink-3">
                          {palette.group}
                          {palette.note ? ` · ${palette.note}` : ""}
                        </span>
                      </span>
                      {active ? (
                        <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cobalt text-on-accent">
                          <Check size={13} aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="mt-0.5 shrink-0 rounded-full border border-subtle bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-3">
                          {palette.mode}
                        </span>
                      )}
                    </span>

                    <span className="mt-3 grid h-11 grid-cols-5 overflow-hidden rounded-[10px] border border-strong">
                      {swatches.map((swatch) => (
                        <span
                          key={swatch.label}
                          title={`${swatch.label} ${swatch.hex}`}
                          style={{ background: swatch.hex }}
                          aria-hidden="true"
                        />
                      ))}
                    </span>

                    <span className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-3">
                      <span className="font-mono">
                        Text {report.textOnBg.toFixed(1)}:1 · Primary {report.primaryOnBg.toFixed(1)}:1
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 font-semibold",
                          report.passes
                            ? "border-emerald/25 bg-emerald/10 text-emerald"
                            : "border-amber/25 bg-amber/10 text-amber"
                        )}
                      >
                        {report.passes ? "WCAG AA" : "Check contrast"}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Fonts */}
        <section id="fonts" aria-labelledby="fonts-heading" className="mt-16">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="label">Step 2 · Type</p>
              <h2 id="fonts-heading" className="mt-1 font-display text-3xl leading-tight text-ink sm:text-4xl">
                Pick a font pairing.
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
                Your supplied fonts are tagged “Your fonts”. The rest are researched heading + body pairings. Only the
                chosen families load from Google Fonts, and the monospace meta font stays JetBrains Mono.
              </p>
            </div>
            <p className="text-xs font-medium text-ink-3">
              Showing {filteredFonts.length} of {FONT_PAIRINGS.length}
            </p>
          </div>

          <div className="relative mt-6 max-w-md">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input
              type="search"
              value={fontQuery}
              onChange={(e) => setFontQuery(e.target.value)}
              placeholder="Search fonts by family or style..."
              aria-label="Search font pairings"
              className={cn(inputClass, "pl-9")}
            />
          </div>

          {filteredFonts.length === 0 ? (
            <p className="mt-6 rounded-[18px] border border-dashed border-strong bg-surface p-8 text-center text-sm text-ink-2">
              No font pairings match that search.
            </p>
          ) : (
            <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredFonts.map((font) => (
                <FontCard
                  key={font.id}
                  font={font}
                  active={selection?.fontId === font.id}
                  onSelect={chooseFont}
                />
              ))}
            </div>
          )}
        </section>

        {/* Sources and notes */}
        <section className="mt-16 rounded-[20px] border border-subtle bg-surface p-5 sm:p-6">
          <p className="label">Research notes</p>
          <div className="mt-3 grid gap-4 text-sm leading-relaxed text-ink-2 md:grid-cols-2">
            <p>
              <span className="font-semibold text-ink">Colour.</span> Your picks come from the supplied Coolors lists.
              The 50 extra systems come from{" "}
              <a
                href="https://inspireca.design/blog/beautiful-colour-palettes-for-modern-websites"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-link underline underline-offset-4"
              >
                Inspireca Design&apos;s 50 palettes for modern websites
              </a>
              . Each palette fills background, surface, text, primary and accent roles. Derived tokens get a contrast
              check before they are saved.
            </p>
            <p>
              <span className="font-semibold text-ink">Type.</span> Pairings use Google Fonts and draw on common
              product-design guidance: one expressive heading face plus one readable body face, with a single-family
              option for quiet UI. Contrast ratios use WCAG 2 relative luminance and target 4.5:1 for normal text.
            </p>
            <p className="md:col-span-2">
              <span className="font-semibold text-ink">Apple Glass.</span> An Apple-inspired dev skin: liquid-glass
              surfaces, SF-style system type, pill controls and soft gradients. It uses no Apple logo, copy, images or
              fonts.
            </p>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-ink-3">
            This page is a dev picker. It does not change the repo defaults, the Worker, or what other visitors see.
            Share the CSS with “Copy CSS variables” if you want to promote a winning combo later.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
