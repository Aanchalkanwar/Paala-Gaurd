import { createFileRoute } from "@tanstack/react-router";
import { BellOff } from "lucide-react";
import { useState } from "react";

import { AlertCard } from "@/components/AlertCard";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/common";
import { useAllRuns } from "@/hooks/useFarmData";
import { riskTone } from "@/lib/risk";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/alerts")({
  head: () => ({
    meta: [
      { title: "Frost Alerts — Paala Guard" },
      { name: "description", content: "History of frost alerts with risk level and notification delivery status." },
      { property: "og:title", content: "Frost Alerts — Paala Guard" },
      { property: "og:description", content: "History of frost alerts with risk level and notification delivery status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AlertsPage,
});

const FILTERS = [
  { id: "all", label: "All alerts" },
  { id: "danger", label: "High risk" },
  { id: "warning", label: "Moderate risk" },
  { id: "safe", label: "Low risk" },
] as const;

function AlertsPage() {
  const { farms, runs, isLoading, error, refetch } = useAllRuns();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  if (isLoading) return <LoadingState />;
  if (error || !runs) return <ErrorState error={error} onRetry={refetch} />;
  const shown = runs.filter((r) => filter === "all" || riskTone(r.prediction.riskLevel) === filter);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Frost Alerts" title="Alert history" description="Every alert generated for your farms, newest first." />
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter alerts">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
            className={cn("min-h-10 rounded-full border px-4 text-sm font-medium transition-colors", filter === f.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-forest-deep hover:bg-accent")}>
            {f.label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState icon={BellOff} title="No alerts in this view" description="Try another filter." />
      ) : (
        <div className="space-y-4">{shown.map((r) => <AlertCard key={r.id} run={r} farm={farms?.find((f) => f.id === r.farmId)} />)}</div>
      )}
    </div>
  );
}
