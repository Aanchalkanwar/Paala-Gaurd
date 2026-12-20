import { Cloud, CloudRain, Snowflake, Sun, type LucideIcon } from "lucide-react";
import { format, parseISO } from "date-fns";

import { RiskBadge } from "@/components/common";
import { cn } from "@/lib/utils";
import type { ForecastDay, WeatherCondition } from "@/types";

export const CONDITION: Record<WeatherCondition, { label: string; icon: LucideIcon; bg: string; ink: string }> = {
  sunny: { label: "Sunny", icon: Sun, bg: "wx-sunny", ink: "text-warning-ink" },
  cloudy: { label: "Cloudy", icon: Cloud, bg: "wx-cloudy", ink: "text-muted-foreground" },
  rainy: { label: "Rainy", icon: CloudRain, bg: "wx-rainy", ink: "text-frost-ink" },
  cold: { label: "Cold & clear", icon: Snowflake, bg: "wx-cold", ink: "text-frost-ink" },
};

export function WeatherIcon({ condition, className }: { condition: WeatherCondition; className?: string }) {
  const Icon = CONDITION[condition].icon;
  return <Icon className={cn(CONDITION[condition].ink, className)} aria-label={CONDITION[condition].label} />;
}

export function ForecastCard({ day }: { day: ForecastDay }) {
  const date = parseISO(day.date);
  const meta = CONDITION[day.condition];
  return (
    <article className={cn("surface-hover flex flex-col gap-4 rounded-3xl border border-border p-5 shadow-soft", meta.bg)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="font-display text-lg font-medium text-forest-deep">{format(date, "EEEE")}</p>
          <p className="text-xs text-muted-foreground">{format(date, "d MMM")}</p>
        </div>
        <WeatherIcon condition={day.condition} className="size-9" />
      </div>
      <div>
        <p className="flex items-baseline gap-2">
          <span className="font-display text-4xl font-medium text-forest-deep">{day.minC}°</span>
          <span className="text-sm text-muted-foreground">min</span>
        </p>
        <p className="text-sm text-muted-foreground">
          Max {day.maxC}°C · {meta.label}
        </p>
      </div>
      <RiskBadge level={day.frostRisk} className="self-start" />
    </article>
  );
}
