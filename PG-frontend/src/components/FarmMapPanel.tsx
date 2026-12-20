import { Droplets, Loader2, MapPin, Sparkles, Thermometer } from "lucide-react";
import { Suspense, lazy } from "react";

import { RiskBadge, StatusPill } from "@/components/common";
import { TONE_CLASSES } from "@/lib/risk";
import { cn } from "@/lib/utils";
import type { Farm } from "@/types";

const RiskMap = lazy(() => import("./RiskMap"));

const LEGEND = [
  { tone: "danger", label: "High / Severe" },
  { tone: "warning", label: "Moderate" },
  { tone: "safe", label: "Low" },
] as const;

export function FarmMapPanel({
  farms,
  selectedId,
  onSelect,
}: {
  farms: Farm[];
  selectedId?: string | undefined;
  onSelect: (id: string) => void;
}) {
  const farm = farms.find((f) => f.id === selectedId);
  return (
    <div className="surface overflow-hidden">
      <div className="grid lg:grid-cols-[1fr_20rem]">
        <div className="relative isolate h-80 sm:h-96 lg:h-[26rem]">
          <Suspense
            fallback={
              <div className="grid size-full place-items-center bg-muted text-sm text-muted-foreground">
                <span className="flex items-center gap-2"><Loader2 className="size-4 animate-spin" aria-hidden /> Loading map…</span>
              </div>
            }
          >
            <RiskMap farms={farms} selectedId={selectedId} onSelect={onSelect} />
          </Suspense>
          <ul className="absolute bottom-3 left-3 z-[400] flex flex-wrap gap-x-3 gap-y-1 rounded-full bg-card/95 px-3 py-1.5 text-xs font-medium text-forest-deep shadow-soft">
            {LEGEND.map((l) => (
              <li key={l.tone} className="flex items-center gap-1.5">
                <span className={cn("size-2.5 rounded-full", TONE_CLASSES[l.tone].dot)} aria-hidden /> {l.label}
              </li>
            ))}
          </ul>
        </div>
        <aside className="border-t border-border p-5 lg:border-t-0 lg:border-l" aria-live="polite">
          {farm ? (
            <div className="flex h-full flex-col gap-4">
              <div>
                <p className="eyebrow text-leaf">Selected farm</p>
                <h3 className="mt-1 text-2xl font-medium text-forest-deep">{farm.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="size-3.5 shrink-0" aria-hidden /> {farm.village}
                </p>
              </div>
              {farm.prediction ? <RiskBadge level={farm.prediction.riskLevel} className="self-start" /> : <StatusPill tone="warning" className="self-start">Awaiting first run</StatusPill>}
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-muted p-3">
                  <dt className="text-xs text-muted-foreground">Crop</dt>
                  <dd className="font-medium text-forest-deep">{farm.crop}</dd>
                </div>
                <div className="rounded-2xl bg-muted p-3">
                  <dt className="flex items-center gap-1 text-xs text-muted-foreground"><Thermometer className="size-3" aria-hidden /> Current</dt>
                  <dd className="font-medium text-forest-deep">{farm.weather ? `${farm.weather.temperatureC}°C` : "No reading"}</dd>
                </div>
                <div className="col-span-2 rounded-2xl bg-muted p-3">
                  <dt className="flex items-center gap-1 text-xs text-muted-foreground"><Droplets className="size-3" aria-hidden /> Frost probability</dt>
                  <dd className="font-display text-2xl font-medium text-forest-deep">
                    {farm.prediction ? `${farm.prediction.frostProbabilityPct}%` : "—"}
                  </dd>
                </div>
              </dl>
              <div className="mt-auto rounded-2xl border border-border p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-forest"><Sparkles className="size-3.5" aria-hidden /> Latest advisory</p>
                <p className="mt-1 text-sm text-foreground">{farm.advisory?.summary ?? "No advisory generated yet."}</p>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-32 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
              <MapPin className="size-6 text-leaf" aria-hidden />
              Tap a marker to see the farm's risk details.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
