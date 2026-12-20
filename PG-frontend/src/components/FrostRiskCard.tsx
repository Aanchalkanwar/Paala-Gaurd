import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Droplets, Snowflake, ThermometerSnowflake } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RISK_LABEL, TONE_VAR, riskTone } from "@/lib/risk";
import type { Farm } from "@/types";

export function RiskGauge({ value, color, size = 184 }: { value: number; color: string; size?: number }) {
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`Frost probability ${clamped}%`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-cream/15" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
          style={{ transition: "stroke-dashoffset 800ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="font-display text-5xl font-medium text-cream">{clamped}%</p>
          <p className="eyebrow text-cream/70">Frost probability</p>
        </div>
      </div>
    </div>
  );
}

export function FrostRiskCard({ farm }: { farm: Farm }) {
  const p = farm.prediction;
  if (!p) {
    return (
      <section className="bg-frost-night flex min-h-64 flex-col justify-center rounded-4xl p-6 text-cream shadow-lift sm:p-8">
        <p className="eyebrow text-frost">Tonight's frost risk</p>
        <p className="mt-3 font-display text-3xl">No assessment yet for {farm.name}</p>
        <p className="mt-2 max-w-md text-sm text-cream/75">
          The first prediction appears after the next evening run. You can trigger one from Demo Control.
        </p>
      </section>
    );
  }
  const tone = riskTone(p.riskLevel);
  const color = TONE_VAR[tone];
  const stats = [
    { icon: ThermometerSnowflake, label: "Minimum temperature", value: `${p.minTempC}°C` },
    { icon: Droplets, label: "Dew point", value: `${p.dewPointC}°C` },
    { icon: Clock, label: "Expected risk period", value: p.riskPeriod },
  ];
  return (
    <section className="bg-frost-night relative overflow-hidden rounded-4xl p-6 text-cream shadow-lift sm:p-8" aria-labelledby="tonight-risk">
      <Snowflake className="pointer-events-none absolute -top-10 -right-10 size-56 text-cream/5" aria-hidden />
      <div className="relative flex flex-col gap-8 md:flex-row md:items-center">
        <RiskGauge value={p.frostProbabilityPct} color={color} />
        <div className="min-w-0 flex-1">
          <p id="tonight-risk" className="eyebrow text-frost">Tonight's frost risk</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-5xl font-medium tracking-tight sm:text-6xl" style={{ color }}>
              {RISK_LABEL[p.riskLevel].toUpperCase()}
            </span>
            <span className="text-sm text-cream/75">{farm.name} · {farm.crop}</span>
          </p>
          <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-cream/10 px-3 py-1.5 text-sm font-semibold" style={{ color }}>
            <span className="pulse-ring size-2 rounded-full" style={{ backgroundColor: color }} aria-hidden />
            Status: {p.status}
          </span>
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            {stats.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-2xl bg-cream/10 p-3">
                <dt className="flex items-center gap-1.5 text-xs text-cream/70">
                  <Icon className="size-3.5" aria-hidden /> {label}
                </dt>
                <dd className="mt-1 font-display text-2xl font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <Button asChild variant="secondary" size="lg" className="mt-6 h-11 rounded-full px-6">
            <Link to="/advisories">
              View AI Advisory <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
