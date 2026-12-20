import { createFileRoute } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { BookOpen, Sparkles } from "lucide-react";

import { DemoBadge, EmptyState, ErrorState, LoadingState, PageHeader, RiskBadge } from "@/components/common";
import { VoicePlayer } from "@/components/VoicePlayer";
import { useFarms } from "@/hooks/useFarmData";
import { api } from "@/services/api";

export const Route = createFileRoute("/_authenticated/advisories")({
  head: () => ({
    meta: [
      { title: "AI Advisories — Paala Guard" },
      { name: "description", content: "Crop-specific frost protection advice for each of your farms." },
      { property: "og:title", content: "AI Advisories — Paala Guard" },
      { property: "og:description", content: "Crop-specific frost protection advice for each of your farms." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdvisoriesPage,
});

function AdvisoriesPage() {
  const { data: farms, isLoading, error, refetch } = useFarms();
  if (isLoading) return <LoadingState />;
  if (error || !farms) return <ErrorState error={error} onRetry={() => void refetch()} />;
  const withAdvice = farms.filter((f) => f.advisory);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="AI Advisories" title="AI-Powered Crop Protection" description="Advisories come from the backend's verified sources." actions={api.isDemo ? <DemoBadge label="Sample advisories, not verified guidance" /> : undefined} />
      {withAdvice.length === 0 ? (
        <EmptyState icon={Sparkles} title="No advisories yet" description="Advisories are generated during the evening run." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {withAdvice.map((f) => (
            <article key={f.id} className="surface flex flex-col gap-4 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-medium text-forest-deep">{f.name}</h2>
                  <p className="text-sm text-muted-foreground">{f.crop} · {f.growthStage}</p>
                </div>
                {f.prediction && <RiskBadge level={f.prediction.riskLevel} />}
              </div>
              <p className="text-sm font-medium text-forest-deep">{f.advisory!.summary}</p>
              <div>
                <p className="eyebrow text-leaf">Recommended protective measures</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm marker:text-leaf">
                  {f.advisory!.measures.map((m) => <li key={m}>{m}</li>)}
                </ul>
              </div>
              <p className="flex items-start gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <BookOpen className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden />
                <span>Source: {f.advisory!.source}<br />Generated {format(parseISO(f.advisory!.generatedAt), "d MMM yyyy, h:mm a")}</span>
              </p>
              <div className="mt-auto"><VoicePlayer audioUrl={f.advisory!.audioUrl} text={f.advisory!.alertText} /></div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
