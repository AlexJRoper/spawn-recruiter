"use client";

import { useState } from "react";
import { Flag, ShieldAlert } from "lucide-react";
import { Button, Field, Modal, selectClass, textareaClass } from "@/components/ui";
import { useSpawn } from "@/lib/store";
import { cn } from "@/lib/utils";

const REPORT_REASONS = [
  "Suspicious payment / scam attempt",
  "Phishing / cookie or password request",
  "Fake portfolio or stolen work",
  "Off-platform fee or upfront deposit",
  "Harassment or spam",
  "Other",
];

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  targetType: "developer" | "job";
  targetId: string;
  targetName: string;
}

export function ReportModal({ open, onClose, targetType, targetId, targetName }: ReportModalProps) {
  const submitReport = useSpawn((s) => s.submitReport);
  const [reason, setReason] = useState(REPORT_REASONS[0]!);
  const [details, setDetails] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitReport({
      targetType,
      targetId,
      targetName,
      reason,
      details: details.trim() || "No additional details provided.",
    });
    setDetails("");
    setReason(REPORT_REASONS[0]!);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Report ${targetType}`}
      description={`Flag "${targetName}" for review in the Spawn Trust & Safety queue.`}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-[12px] border border-amber/25 bg-amber/[0.08] p-3 text-xs leading-relaxed text-amber">
          <ShieldAlert size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>Reports are reviewed locally in this demo workspace and never expose your private details.</span>
        </div>

        <Field label="Reason" htmlFor="report-reason">
          <select
            id="report-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={cn(selectClass, "w-full")}
          >
            {REPORT_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Details (optional)" htmlFor="report-details">
          <textarea
            id="report-details"
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Paste suspicious messages, links, or describe what happened..."
            className={textareaClass}
          />
        </Field>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm">
            <Flag size={14} aria-hidden="true" />
            Submit report
          </Button>
        </div>
      </form>
    </Modal>
  );
}
