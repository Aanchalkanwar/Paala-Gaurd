import { Check, Circle, Loader2, X } from "lucide-react";

import { cn } from "@/lib/utils";
import type { StepStatus, TimelineStep } from "@/types";

const STATUS: Record<StepStatus, { label: string; node: string; text: string }> = {
  completed: { label: "Completed", node: "bg-leaf text-cream border-leaf", text: "text-forest" },
  processing: { label: "Processing", node: "bg-frost text-frost-ink border-frost", text: "text-frost-ink" },
  failed: { label: "Failed", node: "bg-danger text-cream border-danger", text: "text-danger-ink" },
  pending: { label: "Pending", node: "bg-card text-muted-foreground border-border", text: "text-muted-foreground" },
};

function StepIcon({ status }: { status: StepStatus }) {
  if (status === "completed") return <Check className="size-4" aria-hidden />;
  if (status === "processing") return <Loader2 className="size-4 animate-spin" aria-hidden />;
  if (status === "failed") return <X className="size-4" aria-hidden />;
  return <Circle className="size-3" aria-hidden />;
}

export function ExecutionTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="relative space-y-1">
      {steps.map((step, i) => {
        const s = STATUS[step.status];
        const last = i === steps.length - 1;
        return (
          <li key={step.id} className="relative flex gap-4 pb-5 last:pb-0">
            {!last && (
              <span
                className={cn("absolute top-9 bottom-0 left-[17px] w-0.5 rounded-full", step.status === "completed" ? "bg-leaf" : "bg-border")}
                aria-hidden
              />
            )}
            <span className={cn("relative z-10 grid size-9 shrink-0 place-items-center rounded-full border-2 transition-colors duration-300", s.node)}>
              <StepIcon status={step.status} />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className={cn("text-sm font-semibold", step.status === "pending" ? "text-muted-foreground" : "text-forest-deep")}>
                  <span className="mr-1.5 text-muted-foreground">{i + 1}.</span>
                  {step.label}
                </p>
                <span className={cn("text-xs font-semibold", s.text)}>{s.label}</span>
              </div>
              {step.detail && step.status !== "pending" && <p className="mt-0.5 text-xs text-muted-foreground">{step.detail}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
