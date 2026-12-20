import { AlertTriangle, FlaskConical, Loader2, RefreshCw, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { RISK_LABEL, TONE_CLASSES, riskTone, type RiskTone } from "@/lib/risk";
import { cn } from "@/lib/utils";
import type { RiskLevel } from "@/types";

export function DemoBadge({ label = "Demo data", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning-ink",
        className,
      )}
      title="Sample values for demonstration. Not real forecasts."
    >
      <FlaskConical className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}

export function StatusPill({ tone, children, className }: { tone: RiskTone; children: ReactNode; className?: string | undefined }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        TONE_CLASSES[tone].badge,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", TONE_CLASSES[tone].dot)} aria-hidden />
      {children}
    </span>
  );
}

export function RiskBadge({ level, className }: { level: RiskLevel; className?: string }) {
  return (
    <StatusPill tone={riskTone(level)} className={className}>
      {RISK_LABEL[level]} frost risk
    </StatusPill>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow text-leaf">{eyebrow}</p>}
        <h1 className="mt-1 text-3xl font-medium text-forest-deep sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "safe",
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: RiskTone | "frost";
}) {
  const iconClass =
    tone === "frost" ? "bg-frost-soft text-frost-ink" : cn(TONE_CLASSES[tone].soft, TONE_CLASSES[tone].text);
  return (
    <div className="surface surface-hover flex items-center gap-4 p-4 sm:p-5">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", iconClass)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
        <p className="font-display text-2xl font-medium text-forest-deep">{value}</p>
        {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="surface flex min-h-48 items-center justify-center gap-3 p-8 text-sm text-muted-foreground" role="status">
      <Loader2 className="size-5 animate-spin text-leaf" aria-hidden />
      {label}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : "Something went wrong while loading this data.";
  return (
    <div className="surface flex min-h-48 flex-col items-center justify-center gap-3 p-8 text-center" role="alert">
      <span className="grid size-11 place-items-center rounded-2xl bg-danger-soft text-danger-ink">
        <AlertTriangle className="size-5" aria-hidden />
      </span>
      <p className="font-display text-lg text-forest-deep">This data could not be loaded</p>
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" className="rounded-full" onClick={onRetry}>
          <RefreshCw /> Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="surface flex min-h-48 flex-col items-center justify-center gap-3 border-dashed p-8 text-center">
      <span className="grid size-11 place-items-center rounded-2xl bg-leaf-soft text-forest">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="font-display text-lg text-forest-deep">{title}</p>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}

export function SectionTitle({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-xl font-medium text-forest-deep sm:text-2xl">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {action}
    </div>
  );
}
