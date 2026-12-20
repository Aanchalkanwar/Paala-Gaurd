// In-browser stand-in for the team's backend, used only in demo mode. It mirrors the real
// endpoints (GET /farms, GET /farms/{id}/runs, GET /backtest, POST /simulate/*) over the
// central mock dataset so every screen works before the AWS APIs are available.
import {
  DEMO_SOURCE_LABEL,
  createBacktestPoints,
  createInitialFarms,
  createInitialRuns,
  potatoAdvisory,
  potatoPrediction,
  wheatAdvisory,
  wheatPrediction,
} from "@/data/mockData";
import type {
  Advisory,
  AgentAction,
  AgentActionResult,
  BacktestResult,
  EveningSimulationResult,
  Farm,
  FarmRun,
  FeedbackKind,
  NewFarmInput,
  Prediction,
  ReplyResult,
} from "@/types";
import { RISK_LABEL, isAtRisk } from "@/lib/risk";

let farms: Farm[] = createInitialFarms();
let runs: FarmRun[] = createInitialRuns();

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const OBSERVATION: Record<FeedbackKind, string> = {
  no_damage: "Farmer reported no frost damage after the alert.",
  minor_damage: "Farmer reported minor frost damage on part of the crop.",
  severe_damage: "Farmer reported severe frost damage across the field.",
};

const MEMORY: Record<FeedbackKind, string> = {
  no_damage: "Observation saved to agent memory. Outcome recorded as crop protected.",
  minor_damage: "Observation saved to agent memory. This field is flagged as frost-sensitive for future evenings.",
  severe_damage: "Observation saved to agent memory. This field is flagged for earlier, stronger warnings.",
};

function assess(farm: Farm): { prediction: Prediction; advisory: Advisory } {
  const now = new Date().toISOString();
  if (farm.id === "farm-a") return { prediction: potatoPrediction(), advisory: potatoAdvisory(now) };
  if (farm.id === "farm-b") return { prediction: wheatPrediction(), advisory: wheatAdvisory(now) };
  // Farms added during the demo get a simple illustrative assessment from their field type.
  const lowLying = /low/i.test(farm.fieldType);
  const prediction: Prediction = lowLying
    ? {
        riskLevel: "moderate",
        frostProbabilityPct: 48,
        minTempC: 4,
        dewPointC: 2,
        riskPeriod: "Tonight",
        status: "Watch closely",
        factors: [
          { label: "Cool night expected", detail: "Sample minimum of 4°C for this demo run.", impact: "medium" },
          { label: farm.fieldType, detail: "Cold air can settle in low ground overnight.", impact: "medium" },
        ],
      }
    : {
        riskLevel: "low",
        frostProbabilityPct: 15,
        minTempC: 6,
        dewPointC: 3,
        riskPeriod: "Tonight",
        status: "Monitoring",
        factors: [
          { label: "Minimum temperature above threshold", detail: "Sample minimum of 6°C for this demo run.", impact: "low" },
        ],
      };
  const advisory: Advisory = {
    id: `adv-${farm.id}`,
    summary: lowLying
      ? "Keep watch tonight and prepare a light evening irrigation."
      : "No protective action needed tonight.",
    measures: lowLying
      ? ["Give a light irrigation in the evening.", "Check the crop at sunrise and reply on Telegram."]
      : ["Continue routine monitoring."],
    source: DEMO_SOURCE_LABEL,
    generatedAt: now,
    agentExplanation: `${farm.name} grows ${farm.crop.toLowerCase()} on a ${farm.fieldType.toLowerCase()}. For this demo run the frost risk is ${RISK_LABEL[prediction.riskLevel].toLowerCase()}.`,
    alertText: `Update for ${farm.name}. Frost risk tonight is ${RISK_LABEL[prediction.riskLevel].toLowerCase()} for your ${farm.crop.toLowerCase()} crop.`,
    voiceStatus: "sent",
  };
  return { prediction, advisory };
}

export const mockBackend = {
  async getFarms(): Promise<Farm[]> {
    await wait(250);
    return clone(farms);
  },

  async getFarmRuns(farmId: string): Promise<FarmRun[]> {
    await wait(250);
    return clone(runs.filter((r) => r.farmId === farmId).sort((a, b) => b.date.localeCompare(a.date)));
  },

  async getBacktest(from?: string, to?: string): Promise<BacktestResult> {
    await wait(350);
    const points = createBacktestPoints().filter(
      (p) => (!from || p.date >= from) && (!to || p.date <= to),
    );
    return { source: "mock", totalFarms: farms.length, points };
  },

  async onboardFarm(input: NewFarmInput): Promise<Farm> {
    await wait(500);
    const farm: Farm = { ...input, id: `farm-${Date.now().toString(36)}` };
    farms = [...farms, farm];
    return clone(farm);
  },

  async simulateEvening(date: string): Promise<EveningSimulationResult> {
    await wait(500);
    const result: EveningSimulationResult = {
      date,
      source: "mock",
      steps: [],
      predictions: [],
      advisories: [],
      notifications: [],
    };
    const sentAt = new Date().toISOString();

    farms = farms.map((farm) => {
      const { prediction, advisory } = assess(farm);
      const run: FarmRun = {
        id: `${farm.id}-${date}`,
        farmId: farm.id,
        date,
        weather: {
          minC: prediction.minTempC,
          dewPointC: prediction.dewPointC,
          humidityPct: farm.weather?.humidityPct ?? 75,
          windKph: farm.weather?.windKph ?? 6,
          condition: farm.weather?.condition ?? "cold",
        },
        prediction: {
          riskLevel: prediction.riskLevel,
          frostProbabilityPct: prediction.frostProbabilityPct,
        },
        alert: { sentAt, channel: "Telegram", status: "sent" },
        advisory: { summary: advisory.summary, source: advisory.source, status: "generated" },
      };
      runs = [...runs.filter((r) => r.id !== run.id), run];

      result.predictions.push({
        farmId: farm.id,
        farmName: farm.name,
        crop: farm.crop,
        riskLevel: prediction.riskLevel,
        frostProbabilityPct: prediction.frostProbabilityPct,
        minTempC: prediction.minTempC,
      });
      result.advisories.push({
        farmId: farm.id,
        farmName: farm.name,
        summary: advisory.summary,
        source: advisory.source,
      });
      result.notifications.push({
        farmId: farm.id,
        farmName: farm.name,
        channel: "Telegram",
        status: "sent",
      });
      return { ...farm, prediction, advisory };
    });

    const atRisk = result.predictions.filter((p) => isAtRisk(p.riskLevel)).length;
    const n = farms.length;
    result.steps = [
      { id: "farms", label: "Farm data fetched", status: "completed", detail: `${n} farms loaded from the demo dataset` },
      { id: "weather", label: "Weather information collected", status: "completed", detail: `Sample weather for ${n} locations` },
      { id: "agent", label: "Agent prediction requested", status: "completed", detail: "Mock agent call (no backend connected)" },
      { id: "risk", label: "Frost risk assessed", status: "completed", detail: `${atRisk} at risk, ${n - atRisk} low risk` },
      { id: "advisory", label: "AI advisory generated", status: "completed", detail: `${result.advisories.length} sample advisories` },
      { id: "voice", label: "Voice alert generated", status: "completed", detail: "Browser preview voice in demo mode" },
      { id: "telegram", label: "Telegram notification delivered", status: "completed", detail: `${result.notifications.length} simulated deliveries (nothing was actually sent)` },
    ];
    return result;
  },

  async simulateReply(farmId: string, feedback: FeedbackKind): Promise<ReplyResult> {
    await wait(600);
    const farm = farms.find((f) => f.id === farmId);
    if (!farm) throw new Error("Farm not found in the demo dataset.");
    const farmRuns = runs.filter((r) => r.farmId === farmId).sort((a, b) => b.date.localeCompare(a.date));
    const target = farmRuns.find((r) => !r.feedback) ?? farmRuns[0];
    if (!target) throw new Error("Run an evening simulation first so there is an alert to reply to.");
    const observation = OBSERVATION[feedback];
    runs = runs.map((r) =>
      r.id === target.id
        ? {
            ...r,
            feedback: { kind: feedback, note: "Reply sent from Demo Control.", receivedAt: new Date().toISOString() },
            observation,
          }
        : r,
    );
    return {
      source: "mock",
      farmId,
      farmName: farm.name,
      feedback,
      observation,
      memoryStatus: MEMORY[feedback],
    };
  },

  async agentAction(action: AgentAction, farmId: string): Promise<AgentActionResult> {
    await wait(600);
    const farm = farms.find((f) => f.id === farmId);
    if (!farm) throw new Error("Farm not found in the demo dataset.");
    const message: Record<AgentAction, string> = {
      evening: `Mock evening agent run for ${farm.name}. Use "Run Evening Simulation" to see sample predictions.`,
      morning: `Mock morning agent check-in for ${farm.name}. The agent would ask the farmer what they observed.`,
      resume: `Mock resume for ${farm.name}. The agent would continue from its saved state.`,
    };
    return { source: "mock", action, message: message[action] };
  },

  async reset(): Promise<void> {
    await wait(300);
    farms = createInitialFarms();
    runs = createInitialRuns();
  },
};
