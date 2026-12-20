import { createFileRoute } from "@tanstack/react-router";
import { Cloud, CloudSun, Droplets, ThermometerSnowflake, Wind } from "lucide-react";

import { DemoBadge, EmptyState, LoadingState, PageHeader, SectionTitle, StatCard } from "@/components/common";
import { CONDITION, ForecastCard, WeatherIcon } from "@/components/Weather";
import { useSelectedFarm } from "@/hooks/useFarmData";
import { api } from "@/services/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/weather")({
  head: () => ({
    meta: [
      { title: "Weather & Forecast — Paala Guard" },
      { name: "description", content: "Current conditions and the five-day frost outlook for your farm." },
      { property: "og:title", content: "Weather & Forecast — Paala Guard" },
      { property: "og:description", content: "Current conditions and the five-day frost outlook for your farm." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WeatherPage,
});

function WeatherPage() {
  const { farm } = useSelectedFarm();
  if (!farm) return <LoadingState />;
  const w = farm.weather;
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Weather & Forecast" title={farm.name} description={farm.village} actions={api.isDemo ? <DemoBadge label="Sample weather, not a real forecast" /> : undefined} />
      {!w ? (
        <EmptyState icon={CloudSun} title="No weather reading yet" description="Weather appears after the next evening run for this farm." />
      ) : (
        <>
          <section className={cn("flex flex-col gap-6 rounded-4xl border border-border p-6 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-8", CONDITION[w.condition].bg)}>
            <div>
              <p className="eyebrow text-frost-ink">Right now</p>
              <p className="font-display text-7xl font-medium text-forest-deep sm:text-8xl">{w.temperatureC}°</p>
              <p className="text-sm text-muted-foreground">{CONDITION[w.condition].label} · Min {w.minC}°C · Max {w.maxC}°C</p>
            </div>
            <WeatherIcon condition={w.condition} className="size-28 sm:size-36" />
          </section>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Droplets} label="Humidity" value={`${w.humidityPct}%`} tone="frost" />
            <StatCard icon={ThermometerSnowflake} label="Dew point" value={`${w.dewPointC}°C`} tone="frost" />
            <StatCard icon={Wind} label="Wind speed" value={`${w.windKph} km/h`} />
            <StatCard icon={Cloud} label="Cloud cover" value={`${w.cloudCoverPct}%`} />
          </div>
        </>
      )}
      {farm.forecast && farm.forecast.length > 0 && (
        <section className="space-y-4">
          <SectionTitle title="Next five days" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {farm.forecast.map((d) => <ForecastCard key={d.date} day={d} />)}
          </div>
        </section>
      )}
    </div>
  );
}
