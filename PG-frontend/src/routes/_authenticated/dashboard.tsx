import { createFileRoute } from "@tanstack/react-router";
import { BellRing, MessageCircleQuestion, ShieldAlert, Sprout } from "lucide-react";

import { ErrorState, LoadingState, PageHeader, SectionTitle, StatCard } from "@/components/common";
import { FarmCard } from "@/components/FarmCard";
import { FarmMapPanel } from "@/components/FarmMapPanel";
import { FrostRiskCard } from "@/components/FrostRiskCard";
import { CONDITION, WeatherIcon } from "@/components/Weather";
import { WhyPanel } from "@/components/WhyPanel";
import { useAuth } from "@/hooks/useAuth";
import { useAllRuns, useSelectedFarm } from "@/hooks/useFarmData";
import { isAtRisk } from "@/lib/risk";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Overview — Paala Guard" },
      { name: "description", content: "Tonight's frost risk, farms at risk and alerts for your registered farms." },
      { property: "og:title", content: "Overview — Paala Guard" },
      { property: "og:description", content: "Tonight's frost risk, farms at risk and alerts for your registered farms." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening";
}

function Dashboard() {
  const { user } = useAuth();
  const { farms, runs, isLoading, error, refetch } = useAllRuns();
  const { farm, select } = useSelectedFarm();

  if (isLoading) return <LoadingState label="Loading your farms…" />;
  if (error || !farms) return <ErrorState error={error} onRetry={refetch} />;

  const atRisk = farms.filter((f) => isAtRisk(f.prediction?.riskLevel)).length;
  const sent = runs?.filter((r) => r.alert?.status === "sent").length ?? 0;
  const pending = runs?.filter((r) => r.alert?.status === "sent" && isAtRisk(r.prediction.riskLevel) && !r.feedback).length ?? 0;
  const w = farm?.weather;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title={`${greeting()}, ${user?.name.split(" ")[0] ?? "Farmer"}!`}
        description="Your farms are being monitored for frost risk."
        actions={
          w && farm ? (
            <div className="surface flex items-center gap-3 px-4 py-2.5">
              <WeatherIcon condition={w.condition} className="size-7" />
              <div className="text-sm leading-tight">
                <p className="font-display text-xl text-forest-deep">{w.temperatureC}°C</p>
                <p className="text-xs text-muted-foreground">{CONDITION[w.condition].label} · {farm.village.split(",")[0]}</p>
              </div>
            </div>
          ) : undefined
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Sprout} label="Registered farms" value={farms.length} />
        <StatCard icon={ShieldAlert} label="Farms at risk" value={atRisk} tone={atRisk > 0 ? "danger" : "safe"} />
        <StatCard icon={BellRing} label="Alerts sent" value={sent} tone="frost" />
        <StatCard icon={MessageCircleQuestion} label="Pending farmer feedback" value={pending} tone="warning" />
      </div>
      {farm && <FrostRiskCard farm={farm} />}
      <section className="space-y-4">
        <SectionTitle title="Farm risk overview" hint="Select a farm to see why it is at risk." />
        <div className="grid gap-5 md:grid-cols-2">
          {farms.map((f) => (
            <FarmCard key={f.id} farm={f} selected={f.id === farm?.id} onSelect={() => select(f.id)} />
          ))}
        </div>
      </section>
      <section className="space-y-4">
        <SectionTitle title="Farm risk map" hint="Marker colour shows tonight's frost risk." />
        <FarmMapPanel farms={farms} selectedId={farm?.id} onSelect={select} />
      </section>
      {farm && <WhyPanel farm={farm} />}
    </div>
  );
}
