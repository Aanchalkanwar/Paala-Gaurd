import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import { api } from "@/services/api";
import type { AgentAction, Farm, FarmRun, FeedbackKind, NewFarmInput } from "@/types";

export function useFarms() {
  return useQuery({ queryKey: ["farms"], queryFn: api.getFarms });
}

export function useFarmRuns(farmId: string | undefined) {
  return useQuery({
    queryKey: ["runs", farmId],
    queryFn: () => api.getFarmRuns(farmId!),
    enabled: !!farmId,
  });
}

/** Runs of every farm, newest first: the source for alerts and dashboard counters. */
export function useAllRuns() {
  const farms = useFarms();
  const ids = farms.data?.map((f) => f.id) ?? [];
  const runs = useQuery({
    queryKey: ["runs", "all", ids],
    queryFn: async () => {
      const lists = await Promise.all(ids.map((id) => api.getFarmRuns(id)));
      return lists.flat().sort((a, b) => b.date.localeCompare(a.date)) as FarmRun[];
    },
    enabled: farms.isSuccess,
  });
  return {
    farms: farms.data,
    runs: runs.data,
    isLoading: farms.isLoading || (farms.isSuccess && runs.isLoading),
    error: farms.error ?? runs.error,
    refetch: () => {
      void farms.refetch();
      void runs.refetch();
    },
  };
}

export function useBacktest(from: string, to: string) {
  return useQuery({ queryKey: ["backtest", from, to], queryFn: () => api.getBacktest(from, to) });
}

function useRefreshAll() {
  const client = useQueryClient();
  return () => client.invalidateQueries();
}

export function useEveningSimulation() {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: (date: string) => api.simulateEvening(date), onSuccess: refresh });
}

export function useFarmerReply() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: { farmId: string; feedback: FeedbackKind }) => api.simulateReply(input.farmId, input.feedback),
    onSuccess: refresh,
  });
}

export function useResetSimulation() {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: () => api.resetSimulation(), onSuccess: refresh });
}

export function useOnboardFarm() {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: (input: NewFarmInput) => api.agent.onboard(input), onSuccess: refresh });
}

export function useAgentAction() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (input: { action: AgentAction; farmId: string; date: string }) =>
      api.agent.run(input.action, { farmId: input.farmId, date: input.date }),
    onSuccess: refresh,
  });
}

// ---- Selected farm, shared by the top bar and every page ----
const SelectionContext = createContext<{ selectedId: string | undefined; select: (id: string) => void } | null>(null);

export function FarmSelectionProvider({ children }: { children: ReactNode }) {
  const [selectedId, select] = useState<string>();
  const value = useMemo(() => ({ selectedId, select }), [selectedId]);
  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>;
}

/** The farm chosen in the top bar; falls back to the first farm. */
export function useSelectedFarm(): { farm: Farm | undefined; select: (id: string) => void } {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error("useSelectedFarm must be used inside FarmSelectionProvider");
  const { data } = useFarms();
  const farm = data?.find((f) => f.id === ctx.selectedId) ?? data?.[0];
  return { farm, select: ctx.select };
}
