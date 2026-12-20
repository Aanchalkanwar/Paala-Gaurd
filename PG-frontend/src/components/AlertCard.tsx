import { format, parseISO } from "date-fns";
import { Send, Sparkles, ThermometerSnowflake } from "lucide-react";

import { RiskBadge, StatusPill } from "@/components/common";
import { DELIVERY_LABEL, DELIVERY_TONE, TONE_CLASSES, riskTone } from "@/lib/risk";
import { cn } from "@/lib/utils";
import type { Farm, FarmRun } from "@/types";

export function AlertCard({ run, farm }: { run: FarmRun; farm: Farm | undefined }) {
  const tone = riskTone(run.prediction.riskLevel);
  const alert = run.alert;
  return (
    <article className="surface surface-hover relative overflow-hidden p-5 pl-7">
      <span className={cn("absolute inset-y-0 left-0 w-2", TONE_CLASSES[tone].dot)} aria-hidden />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xl font-medium text-forest-deep">{farm?.name ?? run.farmId}</h3>
          <p className="text-sm text-muted-foreground">{farm?.crop ?? "Crop not recorded"} · {format(parseISO(run.date), "EEE, d MMM yyyy")}</p>
        </div>
        <RiskBadge level={run.prediction.riskLevel} />
      </div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><ThermometerSnowflake className="size-3.5" aria-hidden /> Predicted temperature</dt>
          <dd className="font-display text-2xl font-medium text-forest-deep">{run.weather.minC}°C</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Alert generated</dt>
          <dd className="mt-1 font-medium text-forest-deep">{alert ? format(parseISO(alert.sentAt), "d MMM, h:mm a") : "Not generated"}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><Send className="size-3.5" aria-hidden /> Notification{alert ? ` · ${alert.channel}` : ""}</dt>
          <dd className="mt-1">
            {alert ? <StatusPill tone={DELIVERY_TONE[alert.status]}>{DELIVERY_LABEL[alert.status]}</StatusPill> : <StatusPill tone="warning">Pending</StatusPill>}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><Sparkles className="size-3.5" aria-hidden /> Advisory</dt>
          <dd className="mt-1">
            <StatusPill tone={run.advisory?.status === "generated" ? "safe" : "warning"}>
              {run.advisory?.status === "generated" ? "Generated" : "Pending"}
            </StatusPill>
          </dd>
        </div>
      </dl>
    </article>
  );
}
