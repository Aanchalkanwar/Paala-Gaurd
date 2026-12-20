import { Loader2, Moon, RotateCw, Sunrise, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DemoBadge } from "@/components/common";
import { Button } from "@/components/ui/button";
import { useAgentAction } from "@/hooks/useFarmData";
import type { AgentAction, AgentActionResult, Farm } from "@/types";

const ACTIONS: { id: AgentAction; label: string; icon: LucideIcon }[] = [
  { id: "evening", label: "Run evening agent", icon: Moon },
  { id: "morning", label: "Run morning agent", icon: Sunrise },
  { id: "resume", label: "Resume agent", icon: RotateCw },
];

/** Direct calls to POST /agent/evening, /agent/morning and /agent/resume for one farm. */
export function AgentActions({ farm, date }: { farm: Farm | undefined; date: string }) {
  const agent = useAgentAction();
  const [result, setResult] = useState<AgentActionResult>();

  async function run(action: AgentAction) {
    if (!farm) return;
    try {
      setResult(await agent.mutateAsync({ action, farmId: farm.id, date }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The agent request failed.");
    }
  }

  return (
    <section className="surface space-y-4 p-5 sm:p-6">
      <div>
        <p className="eyebrow text-leaf">Step 3 · Agent actions</p>
        <h2 className="mt-1 text-xl font-medium text-forest-deep">Call the agent directly{farm ? ` for ${farm.name}` : ""}</h2>
        <p className="text-sm text-muted-foreground">Calls POST /agent/evening, /agent/morning or /agent/resume for the selected farm and date.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {ACTIONS.map(({ id, label, icon: Icon }) => (
          <Button key={id} variant="outline" disabled={agent.isPending || !farm || !date} onClick={() => run(id)} className="h-12 rounded-2xl">
            {agent.isPending && agent.variables?.action === id ? <Loader2 className="animate-spin" /> : <Icon />} {label}
          </Button>
        ))}
      </div>
      {result && (
        <div className="space-y-2 rounded-2xl bg-muted p-4 text-sm" role="status">
          {result.source === "mock" && <DemoBadge label="Mock response" />}
          <p>{result.message}</p>
          {result.payload !== undefined && (
            <pre className="max-h-56 overflow-auto rounded-xl bg-card p-3 text-xs">{JSON.stringify(result.payload, null, 2)}</pre>
          )}
        </div>
      )}
    </section>
  );
}
