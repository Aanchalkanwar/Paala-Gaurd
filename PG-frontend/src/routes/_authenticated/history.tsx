import { createFileRoute } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { History } from "lucide-react";

import { EmptyState, ErrorState, LoadingState, PageHeader, RiskBadge, StatusPill } from "@/components/common";
import { WeatherIcon } from "@/components/Weather";
import { useFarmRuns, useSelectedFarm } from "@/hooks/useFarmData";
import { DELIVERY_LABEL, DELIVERY_TONE, FEEDBACK_LABEL, FEEDBACK_TONE } from "@/lib/risk";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({
    meta: [
      { title: "Farm History — Paala Guard" },
      { name: "description", content: "Past weather, frost predictions, alerts and farmer feedback for each farm." },
      { property: "og:title", content: "Farm History — Paala Guard" },
      { property: "og:description", content: "Past weather, frost predictions, alerts and farmer feedback for each farm." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const { farm } = useSelectedFarm();
  const { data: runs, isLoading, error, refetch } = useFarmRuns(farm?.id);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Farm History" title={farm?.name ?? "Farm history"} description="Choose a farm in the top bar to inspect its history." />
      {isLoading || !farm ? <LoadingState /> : error || !runs ? <ErrorState error={error} onRetry={() => void refetch()} /> : runs.length === 0 ? (
        <EmptyState icon={History} title="No history yet" description="Records appear after the first evening run." />
      ) : (
        <ol className="relative space-y-4 border-l-2 border-border pl-6">
          {runs.map((r) => (
            <li key={r.id} className="relative">
              <span className="absolute top-6 -left-[31px] size-3 rounded-full border-2 border-card bg-leaf" aria-hidden />
              <article className="surface space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-medium text-forest-deep">{format(parseISO(r.date), "EEEE, d MMM yyyy")}</h2>
                  <RiskBadge level={r.prediction.riskLevel} />
                </div>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5"><WeatherIcon condition={r.weather.condition} className="size-4" /> Min {r.weather.minC}°C</span>
                  <span>Dew point {r.weather.dewPointC}°C</span><span>Humidity {r.weather.humidityPct}%</span><span>Wind {r.weather.windKph} km/h</span>
                  <span>Frost probability {r.prediction.frostProbabilityPct}%</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {r.alert && <StatusPill tone={DELIVERY_TONE[r.alert.status]}>Alert {DELIVERY_LABEL[r.alert.status].toLowerCase()} · {r.alert.channel}</StatusPill>}
                  {r.feedback ? <StatusPill tone={FEEDBACK_TONE[r.feedback.kind]}>{FEEDBACK_LABEL[r.feedback.kind]}</StatusPill> : <StatusPill tone="warning">No farmer feedback</StatusPill>}
                </div>
                {r.advisory && <p className="text-sm"><span className="font-semibold text-forest-deep">Advisory: </span>{r.advisory.summary}</p>}
                {r.feedback && <p className="text-sm"><span className="font-semibold text-forest-deep">Farmer feedback: </span>{r.feedback.note}</p>}
                {r.observation && <p className="text-sm"><span className="font-semibold text-forest-deep">Crop observation: </span>{r.observation}</p>}
              </article>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
