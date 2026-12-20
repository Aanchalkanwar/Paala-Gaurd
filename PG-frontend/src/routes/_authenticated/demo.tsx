import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { Loader2, MessageSquareReply, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { AgentActions } from "@/components/AgentActions";
import { DemoBadge, PageHeader, RiskBadge, StatusPill } from "@/components/common";
import { ExecutionTimeline } from "@/components/ExecutionTimeline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceReply } from "@/components/VoiceReply";
import { useEveningSimulation, useFarmerReply, useFarms, useResetSimulation, useSelectedFarm } from "@/hooks/useFarmData";
import { DELIVERY_LABEL, DELIVERY_TONE, FEEDBACK_LABEL, FEEDBACK_TONE, isAtRisk } from "@/lib/risk";
import { DEFAULT_STEPS, api } from "@/services/api";
import type { EveningSimulationResult, FeedbackKind, ReplyResult, TimelineStep } from "@/types";

export const Route = createFileRoute("/_authenticated/demo")({
  head: () => ({
    meta: [
      { title: "Demo Control — Paala Guard" },
      { name: "description", content: "Run the evening frost simulation and send a farmer reply to see the automation live." },
      { property: "og:title", content: "Demo Control — Paala Guard" },
      { property: "og:description", content: "Run the evening frost simulation and send a farmer reply to see the automation live." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DemoPage,
});

const pendingSteps = (): TimelineStep[] => DEFAULT_STEPS.map((s) => ({ ...s, status: "pending" }));
const REPLIES: FeedbackKind[] = ["no_damage", "minor_damage", "severe_damage"];

function DemoPage() {
  const [date, setDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [steps, setSteps] = useState<TimelineStep[]>(pendingSteps);
  const [result, setResult] = useState<EveningSimulationResult>();
  const [reply, setReply] = useState<ReplyResult>();
  const [running, setRunning] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const evening = useEveningSimulation();
  const farmerReply = useFarmerReply();
  const reset = useResetSimulation();
  const { data: farms } = useFarms();
  const { farm } = useSelectedFarm();

  useEffect(() => () => window.clearInterval(timer.current), []);

  async function run() {
    window.clearInterval(timer.current);
    setRunning(true);
    setResult(undefined);
    setSteps(pendingSteps().map((s, i) => (i === 0 ? { ...s, status: "processing" } : s)));
    try {
      const res = await evening.mutateAsync(date);
      if (res.source === "live") {
        // Show exactly what the backend reported.
        setSteps(res.steps.length > 0 ? res.steps : pendingSteps());
        setResult(res);
        setRunning(false);
        return;
      }
      // Demo mode: replay the mock steps one by one.
      let i = 0;
      timer.current = window.setInterval(() => {
        i += 1;
        setSteps(res.steps.map((s, idx) => (idx < i ? s : { ...s, status: idx === i ? "processing" : "pending" })));
        if (i >= res.steps.length) {
          window.clearInterval(timer.current);
          setResult(res);
          setRunning(false);
        }
      }, 650);
    } catch (err) {
      setSteps((prev) => prev.map((s) => (s.status === "processing" ? { ...s, status: "failed", detail: err instanceof Error ? err.message : "Request failed" } : s)));
      setRunning(false);
      toast.error("The evening simulation failed.");
    }
  }

  async function sendReply(kind: FeedbackKind) {
    if (!farm) return;
    try {
      setReply(await farmerReply.mutateAsync({ farmId: farm.id, feedback: kind }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The reply could not be sent.");
    }
  }

  async function doReset() {
    window.clearInterval(timer.current);
    await reset.mutateAsync();
    setSteps(pendingSteps());
    setResult(undefined);
    setReply(undefined);
    setRunning(false);
    toast.success("Simulation reset to the initial scenario.");
  }

  const count = (pred: (r: EveningSimulationResult["predictions"][number]) => boolean) => result?.predictions.filter(pred).length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Demo Control" title="Live Simulation & Demo Control" description="Trigger the evening run and a farmer's morning reply to watch the automation work."
        actions={<>
          {api.isDemo && <DemoBadge label="Mock execution" />}
          <Button variant="outline" className="h-10 rounded-full" onClick={doReset} disabled={reset.isPending || running}><RotateCcw /> Reset simulation</Button>
        </>} />

      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <section className="bg-frost-night rounded-4xl p-6 text-cream shadow-lift sm:p-8">
            <p className="eyebrow text-frost">Step 1 · Evening run</p>
            <h2 className="mt-1 text-3xl font-medium">Run tonight's frost assessment</h2>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="text-sm">
                <span className="mb-1.5 block text-cream/75">Simulation date</span>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-12 w-full rounded-xl border-cream/25 bg-cream/10 text-base text-cream sm:w-48" />
              </label>
              <Button variant="secondary" onClick={run} disabled={running || !date} className="h-12 rounded-full px-7 text-base">
                {running ? <Loader2 className="animate-spin" /> : <Play />} Run Evening Simulation
              </Button>
            </div>
            <p className="mt-3 text-xs text-cream/70" role="status">
              {running ? "Simulation running…" : result ? `Completed for ${result.date}` : "Ready. Calls POST /simulate/evening."}
            </p>
          </section>

          {result && (
            <section className="surface space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="mr-auto text-xl font-medium text-forest-deep">Results</h2>
                <StatusPill tone="danger">{count((p) => p.riskLevel === "high" || p.riskLevel === "severe")} high</StatusPill>
                <StatusPill tone="warning">{count((p) => p.riskLevel === "moderate")} moderate</StatusPill>
                <StatusPill tone="safe">{count((p) => !isAtRisk(p.riskLevel))} low</StatusPill>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {result.predictions.map((p) => (
                  <li key={p.farmId} className="rounded-2xl bg-muted p-4">
                    <p className="font-display text-lg text-forest-deep">{p.farmName}</p>
                    <p className="mb-2 text-sm text-muted-foreground">{p.crop} · Min {p.minTempC}°C · {p.frostProbabilityPct}%</p>
                    <RiskBadge level={p.riskLevel} />
                  </li>
                ))}
              </ul>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="eyebrow text-leaf">Advisories generated ({result.advisories.length})</p>
                  <ul className="mt-2 space-y-2 text-sm">{result.advisories.map((a) => <li key={a.farmId}><span className="font-semibold text-forest-deep">{a.farmName}: </span>{a.summary}</li>)}</ul>
                </div>
                <div>
                  <p className="eyebrow text-leaf">Notifications ({result.notifications.length})</p>
                  <ul className="mt-2 space-y-2 text-sm">{result.notifications.map((n) => <li key={n.farmId} className="flex items-center justify-between gap-2"><span>{n.farmName} · {n.channel}</span><StatusPill tone={DELIVERY_TONE[n.status]}>{DELIVERY_LABEL[n.status]}</StatusPill></li>)}</ul>
                </div>
              </div>
            </section>
          )}

          <section className="surface space-y-4 p-5 sm:p-6">
            <div>
              <p className="eyebrow text-leaf">Step 2 · Morning feedback</p>
              <h2 className="mt-1 text-xl font-medium text-forest-deep">Send farmer reply{farm ? ` for ${farm.name}` : ""}</h2>
              <p className="text-sm text-muted-foreground">Calls POST /simulate/reply. Change the farm in the top bar ({farms?.length ?? 0} available).</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {REPLIES.map((k) => (
                <Button key={k} variant="outline" disabled={farmerReply.isPending || !farm} onClick={() => sendReply(k)} className="h-12 rounded-2xl">
                  <MessageSquareReply /> {FEEDBACK_LABEL[k]}
                </Button>
              ))}
            </div>
            {reply && (
              <div className="space-y-2 rounded-2xl bg-muted p-4 text-sm" role="status">
                <StatusPill tone={FEEDBACK_TONE[reply.feedback]}>{reply.farmName}: {FEEDBACK_LABEL[reply.feedback]}</StatusPill>
                <p><span className="font-semibold text-forest-deep">Farm observation: </span>{reply.observation || "Not returned"}</p>
                <p><span className="font-semibold text-forest-deep">Agent memory: </span>{reply.memoryStatus || "Not returned"}</p>
              </div>
            )}
            <VoiceReply />
          </section>

          <AgentActions farm={farm} date={date} />
        </div>

        <aside className="surface h-fit p-5 sm:p-6 lg:sticky lg:top-24">
          <div className="mb-5 flex items-center justify-between gap-2">
            <h2 className="text-xl font-medium text-forest-deep">Execution timeline</h2>
            {api.isDemo && <DemoBadge label="Mock" />}
          </div>
          <ExecutionTimeline steps={steps} />
        </aside>
      </div>
    </div>
  );
}
