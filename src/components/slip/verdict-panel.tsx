"use client";

import { AlertTriangle, CheckCircle2, Copy, ScanLine, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { VERDICT_COPY, type Verdict } from "@/lib/slip/verdict";
import type { SeenSlip } from "@/lib/duplicate";
import { cn } from "@/lib/utils";

type VerdictPanelProps = {
  verdict: Verdict;
  provider: string | null;
  confidence: number | null;
  warnings: string[];
  duplicate: SeenSlip | null;
};

const BUCKET_STYLES = {
  ok: {
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    bar: "[&>[data-slot=progress-indicator]]:bg-emerald-500",
    icon: CheckCircle2,
  },
  suspicious: {
    badge: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    bar: "[&>[data-slot=progress-indicator]]:bg-amber-500",
    icon: AlertTriangle,
  },
  invalid: {
    badge: "bg-red-500/10 text-red-700 dark:text-red-400",
    bar: "[&>[data-slot=progress-indicator]]:bg-red-500",
    icon: ShieldAlert,
  },
} as const;

export function VerdictPanel({
  verdict,
  provider,
  confidence,
  warnings,
  duplicate,
}: VerdictPanelProps) {
  const copy = VERDICT_COPY[verdict.bucket];
  const style = BUCKET_STYLES[verdict.bucket];
  const Icon = style.icon;

  return (
    <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon
            className={cn(
              "size-4",
              verdict.bucket === "ok" && "text-emerald-600 dark:text-emerald-400",
              verdict.bucket === "suspicious" && "text-amber-600 dark:text-amber-400",
              verdict.bucket === "invalid" && "text-red-600 dark:text-red-400",
            )}
          />
          <h2 className="text-sm font-medium">ผลตรวจสลิป</h2>
        </div>
        <Badge className={cn("border-0", style.badge)}>{copy.label}</Badge>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-muted-foreground">คะแนนความน่าเชื่อถือ</span>
          <span className="text-sm font-semibold tabular-nums">
            {verdict.score}
            <span className="text-xs font-normal text-muted-foreground"> / 100</span>
          </span>
        </div>
        <Progress
          value={verdict.score}
          aria-label="คะแนนความน่าเชื่อถือ"
          aria-valuetext={`${verdict.score} จาก 100`}
          className={style.bar}
        />
        <p className="text-xs text-muted-foreground">{copy.description}</p>
      </div>

      {verdict.reasons.length > 0 ? (
        <ul className="space-y-1 text-xs text-muted-foreground">
          {verdict.reasons.map((reason, index) => (
            <li key={`${reason}-${index}`} className="flex items-start gap-1.5">
              <span aria-hidden className="mt-[3px] size-1 shrink-0 rounded-full bg-foreground/40" />
              {reason}
            </li>
          ))}
        </ul>
      ) : null}

      {duplicate ? (
        <p className="flex items-start gap-1.5 rounded-lg bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-400">
          <Copy className="mt-0.5 size-3.5 shrink-0" />
          เคยเห็นรูปนี้ในเบราว์เซอร์นี้แล้วครั้งหนึ่ง (
          {new Date(duplicate.firstSeenAt).toLocaleString("th-TH")})
        </p>
      ) : null}

      {warnings.length > 0 ? (
        <ul className="space-y-1 text-xs text-muted-foreground">
          {warnings.map((warning, index) => (
            <li key={`${warning}-${index}`} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 size-3 shrink-0" />
              {warning}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <ScanLine className="size-3" />
          {provider === "mock" ? "Mock OCR (ยังไม่ตั้งค่า API key)" : `OCR: ${provider ?? "—"}`}
        </span>
        {confidence !== null ? (
          <span className="tabular-nums">
            ความมั่นใจ OCR: {Math.round(confidence * 100)}%
          </span>
        ) : null}
      </div>
    </div>
  );
}
