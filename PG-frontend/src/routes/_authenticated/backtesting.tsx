import { createFileRoute } from "@tanstack/react-router";
import { format, parseISO, subDays } from "date-fns";
import { LineChart as ChartIcon, MessageSquare, ShieldAlert, Sprout } from "lucide-react";
import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { DemoBadge, EmptyState, ErrorState, LoadingState, PageHeader, StatCard } from "@/components/common";
import { Input } from "@/components/ui/input";
import { useBacktest } from "@/hooks/useFarmData";

export const Route = createFileRoute("/_authenticated/backtesting")({
  head: () => ({
    meta: [
      { title: "Backtesting — Paala Guard" },
      { name: "description", content: "Predicted frost risk compared with farmer-reported frost observations." },
      { property: "og:title", content: "Backtesting — Paala Guard" },
      { property: "og:description", content: "Predicted frost risk compared with farmer-reported frost observations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BacktestPage,
});

const iso = (d: Date) => format(d, "yyyy-MM-dd");

function BacktestPage() {
  const [from, setFrom] = useState(() => iso(subDays(new Date(), 14)));
  const [to, setTo] = useState(() => iso(new Date()));
  const { data, isLoading, error, refetch } = useBacktest(from, to);
  const points = data?.points ?? [];
  const sum = (k: "highRiskCount" | "feedbackCount") => points.reduce((n, p) => n + p[k], 0);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Backtesting" title="Frost Prediction Performance" description="Predicted frost risk against what farmers reported the next morning."
        actions={<>
          <Input type="date" aria-label="From date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="h-10 w-auto rounded-xl bg-card" />
          <Input type="date" aria-label="To date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="h-10 w-auto rounded-xl bg-card" />
        </>} />
      {isLoading ? <LoadingState /> : error || !data ? <ErrorState error={error} onRetry={() => void refetch()} /> : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard icon={Sprout} label="Total farms tested" value={data.totalFarms} />
            <StatCard icon={ShieldAlert} label="High-risk predictions" value={sum("highRiskCount")} tone="danger" />
            <StatCard icon={MessageSquare} label="Farmer feedback received" value={sum("feedbackCount")} tone="frost" />
          </div>
          <section className="surface p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-medium text-forest-deep">Predicted vs observed</h2>
              {data.source === "mock" && <DemoBadge label="Demo data, not measured performance" />}
            </div>
            {points.length === 0 ? <EmptyState icon={ChartIcon} title="No results in this date range" /> : (
              <div className="h-72 sm:h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={points} margin={{ left: -16, right: 8, top: 8 }}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={(d: string) => format(parseISO(d), "d MMM")} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} minTickGap={24} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                    <Tooltip labelFormatter={(d: string) => format(parseISO(d), "EEE, d MMM")} contentStyle={{ borderRadius: 14, border: "1px solid var(--border)", background: "var(--card)" }} />
                    <Legend />
                    <Line type="monotone" dataKey="predictedRiskPct" name="Predicted frost risk" stroke="var(--danger)" strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey="observedFrostPct" name="Farms reporting frost" stroke="var(--forest)" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
          <section className="surface p-5 sm:p-6">
            <h2 className="text-xl font-medium text-forest-deep">Performance metrics</h2>
            {data.metrics && data.metrics.length > 0 ? (
              <dl className="mt-4 grid gap-3 sm:grid-cols-3">
                {data.metrics.map((m) => (
                  <div key={m.label} className="rounded-2xl bg-muted p-4"><dt className="text-xs text-muted-foreground">{m.label}</dt><dd className="font-display text-2xl text-forest-deep">{m.value}</dd></div>
                ))}
              </dl>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Accuracy figures are shown only when the backend returns real backtest results. None are available yet.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
