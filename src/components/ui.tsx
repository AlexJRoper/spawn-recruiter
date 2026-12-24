"use client";

import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { cn, initials } from "@/lib/utils";

/* ---------------------------------- Button --------------------------------- */

export type ButtonVariant = "primary" | "secondary" | "ghost" | "accent" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] whitespace-nowrap transition-all duration-200 disabled:opacity-40 disabled:pointer-events-none select-none";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-ink text-inverse border border-ink hover:border-ink-hover hover:bg-ink-hover",
  secondary:
    "bg-elevated text-ink border border-strong hover:border-ink/40 hover:bg-surface",
  ghost: "bg-transparent text-ink-2 hover:text-ink hover:bg-ink/[0.05] border border-transparent",
  accent:
    "bg-cobalt text-on-accent border border-cobalt hover:border-cobalt-deep hover:bg-cobalt-deep",
  danger:
    "bg-danger text-inverse border border-danger hover:border-danger-hover hover:bg-danger-hover",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "px-3.5 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-5 py-2.5 text-sm",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className?: string) {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({ variant = "secondary", size = "md", className, type = "button", loading, disabled, children, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className)}
      data-button-variant={variant}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}

export interface LinkButtonProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  external?: boolean;
}

export function LinkButton({ href, variant = "secondary", size = "md", className, external, ...props }: LinkButtonProps) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={buttonClass(variant, size, className)}
        data-button-variant={variant}
        {...props}
      />
    );
  }
  return <Link href={href} className={buttonClass(variant, size, className)} data-button-variant={variant} {...props} />;
}

/* ---------------------------------- Badge ---------------------------------- */

export type BadgeTone = "emerald" | "amber" | "danger" | "neutral";

const badgeTones: Record<BadgeTone, string> = {
  emerald: "border-emerald/20 bg-emerald/[0.08] text-emerald",
  amber: "border-amber/20 bg-amber/[0.08] text-amber",
  danger: "border-danger/20 bg-danger/[0.08] text-danger",
  neutral: "border-subtle bg-elevated text-ink-2",
};

export function Badge({
  children,
  tone = "neutral",
  className,
  mono,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
  mono?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap",
        mono && "font-mono",
        badgeTones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

/** Small tag for skills and short metadata. */
export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-subtle bg-canvas px-2.5 py-1 text-xs font-medium text-ink-2",
        className
      )}
    >
      {children}
    </span>
  );
}

/* ---------------------------------- Avatar --------------------------------- */

const AVATAR_SIZES = [24, 28, 32, 36, 40, 44, 52, 64, 76, 88, 96, 120] as const;

function snapAvatarSize(size: number): number {
  return AVATAR_SIZES.reduce((best, s) => (Math.abs(s - size) < Math.abs(best - size) ? s : best), AVATAR_SIZES[0]);
}

export function Avatar({
  name,
  size = 36,
  shape = "circle",
  online,
  accent,
  className,
}: {
  name: string;
  accent?: string;
  size?: number;
  shape?: "circle" | "square";
  online?: boolean;
  className?: string;
}) {
  const px = snapAvatarSize(size);
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: px, height: px }}>
      <span
        className={cn(
          "font-display flex h-full w-full items-center justify-center leading-none text-ink",
          shape === "circle" ? "rounded-full" : "rounded-[12px]"
        )}
        style={{
          border: "1px solid var(--avatar-border)",
          background: accent
            ? `color-mix(in srgb, ${accent} 24%, var(--avatar-base))`
            : "var(--avatar-empty)",
          fontSize: Math.round(px * 0.44),
        }}
        aria-hidden="true"
      >
        {initials(name)}
      </span>
      {online === true && (
        <span
          className="absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-surface bg-emerald"
          style={{ width: Math.max(10, Math.round(px * 0.3)), height: Math.max(10, Math.round(px * 0.3)) }}
          role="img"
          aria-label="Online"
        />
      )}
    </span>
  );
}

export function VerifiedCheck({ size = 14, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-emerald text-inverse", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label="Verified"
    >
      <Check size={Math.round(size * 0.7)} strokeWidth={2.75} aria-hidden="true" />
    </span>
  );
}

/* ---------------------------------- Dialog --------------------------------- */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type DialogEntry = {
  panel: HTMLElement;
  portal: HTMLElement | null;
  trigger: HTMLElement | null;
  onClose: () => void;
};

// Open dialogs, lowest first. Only the last entry (the topmost dialog) handles
// Tab and Escape, so a confirm dialog on top of a drawer owns the keyboard.
const dialogStack: DialogEntry[] = [];
let dialogKeysBound = false;
let dialogScrollLocks = 0;
let dialogPrevOverflow = "";
// Inert state of body children before any dialog opened. Recomputed from the
// stack on every open and close so nested dialogs that close together (for
// example a discard confirm and its parent form) always restore the page.
const dialogBaselineInert = new Map<HTMLElement, boolean>();

function syncDialogInert() {
  if (dialogStack.length === 0) {
    dialogBaselineInert.forEach((wasInert, el) => {
      if (document.contains(el)) el.inert = wasInert;
    });
    dialogBaselineInert.clear();
    return;
  }
  const top = dialogStack[dialogStack.length - 1]!;
  const topPortal = top.portal;
  const topChild = topPortal
    ? Array.from(document.body.children).find((child) => child === topPortal || child.contains(topPortal))
    : null;
  Array.from(document.body.children).forEach((child) => {
    if (!(child instanceof HTMLElement)) return;
    if (!dialogBaselineInert.has(child)) dialogBaselineInert.set(child, child.inert);
  });
  dialogBaselineInert.forEach((wasInert, el) => {
    if (document.contains(el)) el.inert = el === topChild ? wasInert : true;
  });
}

function focusableIn(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getAttribute("aria-hidden") !== "true" && (el.offsetWidth > 0 || el.offsetHeight > 0 || el.getClientRects().length > 0)
  );
}

function onDialogKeydown(e: KeyboardEvent) {
  const top = dialogStack[dialogStack.length - 1];
  if (!top) return;
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    top.onClose();
    return;
  }
  if (e.key !== "Tab") return;
  const list = focusableIn(top.panel);
  if (list.length === 0) {
    e.preventDefault();
    top.panel.focus();
    return;
  }
  const first = list[0]!;
  const last = list[list.length - 1]!;
  const active = document.activeElement;
  const inside = !!active && top.panel.contains(active);
  if (e.shiftKey) {
    if (!inside || active === first || active === top.panel) {
      e.preventDefault();
      last.focus();
    }
  } else if (!inside || active === last) {
    e.preventDefault();
    first.focus();
  }
}

/**
 * Shared dialog behaviour: saves and restores focus, focuses the first control,
 * traps Tab inside the topmost panel, closes only the topmost dialog on Escape,
 * locks page scroll and makes sibling content inert while open. Each dialog
 * saves the inert state it inherited and restores exactly that on close.
 */
export function useDialog(open: boolean, onClose: () => void) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    if (!panel) return;

    if (dialogScrollLocks === 0) dialogPrevOverflow = document.body.style.overflow;
    dialogScrollLocks += 1;
    document.body.style.overflow = "hidden";

    const portal = panel.closest<HTMLElement>("[data-dialog-portal]");
    const entry: DialogEntry = { panel, portal, trigger, onClose: () => onCloseRef.current() };
    dialogStack.push(entry);
    // Make every other body child inert; only the topmost dialog stays active.
    syncDialogInert();
    if (!dialogKeysBound) {
      document.addEventListener("keydown", onDialogKeydown, true);
      dialogKeysBound = true;
    }

    const focusTimer = window.setTimeout(() => {
      if (dialogStack[dialogStack.length - 1] !== entry) return;
      const first = focusableIn(panel)[0];
      (first ?? panel).focus();
    }, 0);

    return () => {
      window.clearTimeout(focusTimer);
      const index = dialogStack.indexOf(entry);
      if (index !== -1) dialogStack.splice(index, 1);
      if (dialogStack.length === 0 && dialogKeysBound) {
        document.removeEventListener("keydown", onDialogKeydown, true);
        dialogKeysBound = false;
      }
      syncDialogInert();
      dialogScrollLocks = Math.max(0, dialogScrollLocks - 1);
      if (dialogScrollLocks === 0) document.body.style.overflow = dialogPrevOverflow;

      // Restore focus through a chain. A removed trigger falls back to the
      // topmost open dialog, then to the page's main content. Never BODY.
      if (trigger && document.contains(trigger) && !trigger.closest("[inert]")) {
        trigger.focus();
      } else {
        const top = dialogStack[dialogStack.length - 1];
        if (top) {
          const first = focusableIn(top.panel)[0];
          (first ?? top.panel).focus();
        } else {
          const anchor =
            document.getElementById("main") ?? document.querySelector<HTMLElement>("main") ?? document.querySelector<HTMLElement>("main h1, h1");
          if (anchor) {
            if (!anchor.hasAttribute("tabindex") && anchor.tabIndex < 0) anchor.setAttribute("tabindex", "-1");
            anchor.focus();
          }
        }
      }
    };
  }, [open]);

  return panelRef;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const panelRef = useDialog(open, onClose);
  const titleId = useId();
  const descId = useId();
  if (!open || typeof document === "undefined") return null;
  const widths = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-5xl" };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" data-dialog-portal>
      <div className="fade-in absolute inset-0 bg-scrim backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className={cn(
          "pop-in modal-shadow relative flex max-h-[92dvh] w-full flex-col rounded-t-[24px] border border-strong bg-elevated sm:rounded-[24px]",
          widths[size]
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
      >
        <div className="flex items-start justify-between gap-4 border-b border-subtle px-5 py-5 sm:px-7">
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-[28px] leading-[1.05] text-ink">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-2 max-w-md text-sm leading-relaxed text-ink-2">
                {description}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="inline-flex shrink-0 items-center justify-center rounded-full p-2 text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink"
            aria-label="Close"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-subtle bg-surface px-5 py-4 sm:rounded-b-[24px] sm:px-7">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = "max-w-md",
  side = "right",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
  side?: "right" | "left";
}) {
  const panelRef = useDialog(open, onClose);
  const titleId = useId();
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      className={cn("fixed inset-0 z-50 flex", side === "right" ? "justify-end" : "justify-start")}
      data-dialog-portal
    >
      <div className="fade-in absolute inset-0 bg-scrim backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className={cn(
          "pop-in modal-shadow relative flex h-full w-full flex-col bg-elevated",
          side === "right" ? "border-l border-strong" : "border-r border-strong",
          width
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="flex items-start justify-between gap-4 border-b border-subtle px-6 py-5">
          <div className="min-w-0">
            <h2 id={titleId} className="line-clamp-2 font-display text-[26px] leading-[1.08] text-ink">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs text-ink-2" title={subtitle}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="inline-flex shrink-0 items-center justify-center rounded-full p-2 text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink"
            aria-label="Close panel"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-6">{children}</div>
        {footer && <div className="flex flex-wrap items-center gap-2 border-t border-subtle bg-surface px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "danger",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <span className="sr-only">Confirm this action.</span>
    </Modal>
  );
}

/* ---------------------------------- Fields --------------------------------- */

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
  required,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
}) {
  const errorId = htmlFor ? `${htmlFor}-error` : undefined;
  let control: React.ReactNode = children;
  if (error && React.isValidElement(children)) {
    const child = children as React.ReactElement<Record<string, unknown>>;
    const isFormControl = typeof child.type === "string" && ["input", "textarea", "select"].includes(child.type);
    control = React.cloneElement(child, {
      "aria-invalid": true,
      "aria-describedby": errorId,
      ...(isFormControl && htmlFor && !child.props.id ? { id: htmlFor } : {}),
    });
  }
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink">
          {label}
          {required && <span className="ml-1.5 text-xs font-normal text-ink-3">Required</span>}
        </label>
        {hint && <span className="text-xs text-ink-3">{hint}</span>}
      </div>
      {control}
      {error && errorId && (
        <p id={errorId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass = "input-base";
export const selectClass = "input-base appearance-none cursor-pointer";
export const textareaClass = "input-base min-h-[96px] resize-y leading-relaxed";

/* ------------------------------- Empty state ------------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  headingLevel = 2,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  headingLevel?: 1 | 2 | 3;
}) {
  const Heading = (headingLevel === 1 ? "h1" : headingLevel === 3 ? "h3" : "h2") as "h1" | "h2" | "h3";
  return (
    <div className="flex flex-col items-start rounded-[20px] border border-dashed border-strong bg-surface/60 px-6 py-12">
      {icon && (
        <span className="mb-3 text-ink-3" aria-hidden="true">
          {icon}
        </span>
      )}
      <Heading className="font-display text-[28px] leading-tight text-ink">{title}</Heading>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-2">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
