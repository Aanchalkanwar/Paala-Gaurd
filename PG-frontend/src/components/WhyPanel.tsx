import { format, parseISO } from "date-fns";
import { BookOpen, Bot, Cpu, HelpCircle, Volume2 } from "lucide-react";

import { DemoBadge, EmptyState, StatusPill } from "@/components/common";
import { VoicePlayer } from "@/components/VoicePlayer";
import { DELIVERY_LABEL, DELIVERY_TONE, RISK_LABEL, TONE_CLASSES, riskTone } from "@/lib/risk";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import type { Farm, RiskFactor } from "@/types";

const IMPACT: Record<RiskFactor["impact"], { label: string; width: string; bar: string }> = {
  high: { label: "Strong", width: "w-full", bar: "bg-danger" },
  medium: { label: "Medium", width: "w-2/3", bar: "bg-warning" },
  low: { label: "Minor", width: "w-1/3", bar: "bg-leaf" },
};

/** Explains a prediction, keeping the engine's numbers apart from the AI agent's wording. */
export function WhyPanel({ farm }: { farm: Farm }) {
  const { prediction: p, advisory: a } = farm;
  if (!p) {
    return (
      <EmptyState
        icon={HelpCircle}
        title="Why is this farm at risk?"
        description={`No prediction is available for ${farm.name} yet. The explanation appears after the next evening run.`}
      />
    );
  }
  const tone = riskTone(p.riskLevel);

  return (
    <section className="surface p-5 sm:p-7" aria-labelledby="why-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-leaf">AI explanation</p>
          <h2 id="why-title" className="mt-1 text-2xl font-medium text-forest-deep sm:text-3xl">Why is this farm at risk?</h2>
        </div>
        {api.isDemo && <DemoBadge label="Demo explanation" />}
      </div>

      <p className={cn("mt-4 inline-flex flex-wrap items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold tracking-wide", TONE_CLASSES[tone].soft, TONE_CLASSES[tone].text)}>
        {farm.name.toUpperCase()} — {RISK_LABEL[p.riskLevel].toUpperCase()} RISK
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Prediction engine */}
        <div className="rounded-3xl bg-muted p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-forest-deep">
            <Cpu className="size-4 text-leaf" aria-hidden /> Prediction engine output
          </p>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              ["Probability", `${p.frostProbabilityPct}%`],
              ["Min temp", `${p.minTempC}°C`],
              ["Dew point", `${p.dewPointC}°C`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-card p-3">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-display text-xl font-medium text-forest-deep">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Risk contributing factors</p>
          <ul className="mt-3 space-y-3">
            {p.factors.map((f) => (
              <li key={f.label}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm font-medium text-forest-deep">{f.label}</p>
                  <span className="shrink-0 text-xs text-muted-foreground">{IMPACT[f.impact].label}</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-card">
                  <div className={cn("h-full rounded-full", IMPACT[f.impact].width, IMPACT[f.impact].bar)} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{f.detail}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* AI agent */}
        <div className="flex flex-col gap-4">
          <div className="rounded-3xl border border-border p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-forest-deep">
              <Bot className="size-4 text-leaf" aria-hidden /> AI agent's explanation
            </p>
            <p className="mt-3 text-sm leading-relaxed text-foreground">
              {a?.agentExplanation ?? "The agent has not written an explanation for this prediction yet."}
            </p>
          </div>
          {a && (
            <div className="rounded-3xl border border-border p-5">
              <p className="text-sm font-semibold text-forest-deep">Crop-specific advisory</p>
              <p className="mt-2 text-sm text-foreground">{a.summary}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-foreground marker:text-leaf">
                {a.measures.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex items-start gap-2">
                  <BookOpen className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden />
                  <div>
                    <dt className="text-xs text-muted-foreground">Advisory source</dt>
                    <dd className="font-medium text-forest-deep">{a.source}</dd>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Volume2 className="size-4 shrink-0 text-leaf" aria-hidden />
                  <dt className="text-xs text-muted-foreground">Voice notification</dt>
                  <dd><StatusPill tone={DELIVERY_TONE[a.voiceStatus]}>{DELIVERY_LABEL[a.voiceStatus]}</StatusPill></dd>
                  <dd className="ml-auto text-xs text-muted-foreground">{format(parseISO(a.generatedAt), "d MMM, h:mm a")}</dd>
                </div>
              </dl>
            </div>
          )}
          {a && <VoicePlayer audioUrl={a.audioUrl} text={a.alertText} />}
        </div>
      </div>
    </section>
  );
}
