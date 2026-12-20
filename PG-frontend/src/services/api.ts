// Single API layer for the app. With VITE_API_BASE_URL set, every call goes to the team's
// backend (n8n / LangGraph on AWS behind it); without it, the same functions answer from the
// local mock backend. Screens only import from here and never talk to AWS services directly.
import type {
  AgentAction,
  AgentActionResult,
  BacktestResult,
  EveningSimulationResult,
  Farm,
  FarmRun,
  FeedbackKind,
  NewFarmInput,
  ReplyResult,
  TimelineStep,
} from "@/types";
import { auth } from "./auth";
import { API_BASE_URL, IS_DEMO_DATA } from "./config";
import { mockBackend } from "./mockBackend";

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Query = Record<string, string | undefined>;

async function request<T>(method: "GET" | "POST", path: string, opts: { query?: Query; body?: unknown } = {}): Promise<T> {
  const url = new URL(`${API_BASE_URL}${path}`);
  for (const [key, value] of Object.entries(opts.query ?? {})) {
    if (value) url.searchParams.set(key, value);
  }
  const token = await auth.getIdToken();
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
    });
  } catch {
    throw new ApiError("Could not reach the backend. Check the connection and the API address.");
  }
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new ApiError(text.slice(0, 200) || `The backend answered with status ${response.status}.`, response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Accepts either a bare array or an envelope such as { farms: [...] } / { items: [...] }. */
function asArray<T>(payload: unknown, ...keys: string[]): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    for (const key of [...keys, "items", "data"]) {
      const value = (payload as Record<string, unknown>)[key];
      if (Array.isArray(value)) return value as T[];
    }
  }
  return [];
}

export const DEFAULT_STEPS: Pick<TimelineStep, "id" | "label">[] = [
  { id: "farms", label: "Farm data fetched" },
  { id: "weather", label: "Weather information collected" },
  { id: "agent", label: "Agent prediction requested" },
  { id: "risk", label: "Frost risk assessed" },
  { id: "advisory", label: "AI advisory generated" },
  { id: "voice", label: "Voice alert generated" },
  { id: "telegram", label: "Telegram notification delivered" },
];

export const api = {
  isDemo: IS_DEMO_DATA,

  // ---- Dashboard APIs ----
  async getFarms(): Promise<Farm[]> {
    if (IS_DEMO_DATA) return mockBackend.getFarms();
    return asArray<Farm>(await request("GET", "/farms"), "farms");
  },

  async getFarmRuns(farmId: string): Promise<FarmRun[]> {
    if (IS_DEMO_DATA) return mockBackend.getFarmRuns(farmId);
    return asArray<FarmRun>(await request("GET", `/farms/${encodeURIComponent(farmId)}/runs`), "runs");
  },

  async getBacktest(from?: string, to?: string): Promise<BacktestResult> {
    if (IS_DEMO_DATA) return mockBackend.getBacktest(from, to);
    const raw = await request<Partial<BacktestResult>>("GET", "/backtest", { query: { from, to } });
    return {
      source: "live",
      totalFarms: raw.totalFarms ?? 0,
      points: asArray(raw, "points"),
      ...(raw.metrics ? { metrics: raw.metrics } : {}),
    };
  },

  // ---- Simulation APIs ----
  async simulateEvening(date: string): Promise<EveningSimulationResult> {
    if (IS_DEMO_DATA) return mockBackend.simulateEvening(date);
    const raw = await request<Partial<EveningSimulationResult>>("POST", "/simulate/evening", { query: { date } });
    return {
      date: raw.date ?? date,
      source: "live",
      // Only steps reported by the backend are shown; nothing is assumed to have succeeded.
      steps: asArray(raw, "steps"),
      predictions: asArray(raw, "predictions"),
      advisories: asArray(raw, "advisories"),
      notifications: asArray(raw, "notifications"),
    };
  },

  async simulateReply(farmId: string, feedback: FeedbackKind): Promise<ReplyResult> {
    if (IS_DEMO_DATA) return mockBackend.simulateReply(farmId, feedback);
    const raw = await request<Partial<ReplyResult>>("POST", "/simulate/reply", { body: { farmId, feedback } });
    return {
      source: "live",
      farmId,
      farmName: raw.farmName ?? farmId,
      feedback,
      observation: raw.observation ?? "",
      memoryStatus: raw.memoryStatus ?? "",
    };
  },

  /** Restores the initial demo scenario. Only meaningful in demo mode. */
  async resetSimulation(): Promise<void> {
    if (IS_DEMO_DATA) await mockBackend.reset();
  },

  // ---- Agent APIs ----
  agent: {
    async onboard(input: NewFarmInput): Promise<Farm> {
      if (IS_DEMO_DATA) return mockBackend.onboardFarm(input);
      return request<Farm>("POST", "/agent/onboard", { body: input });
    },
    /** POST /agent/evening, /agent/morning or /agent/resume for one farm. */
    async run(action: AgentAction, body: { farmId: string; date: string }): Promise<AgentActionResult> {
      if (IS_DEMO_DATA) return mockBackend.agentAction(action, body.farmId);
      const payload = await request<unknown>("POST", `/agent/${action}`, { body });
      const record = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
      const text = record["message"] ?? record["status"];
      return {
        source: "live",
        action,
        message: typeof text === "string" && text ? text : "The backend accepted the request.",
        payload,
      };
    },
  },

  // ---- Voice APIs (Polly / Transcribe stay behind the backend) ----
  voice: {
    /** Returns the URL of the generated audio file, or undefined in demo mode. */
    async speak(text: string, language: string): Promise<string | undefined> {
      if (IS_DEMO_DATA) return undefined;
      const raw = await request<{ audioUrl?: string; url?: string }>("POST", "/voice/speak", { body: { text, language } });
      return raw.audioUrl ?? raw.url;
    },
    async listen(audio: Blob, language: string): Promise<string> {
      if (IS_DEMO_DATA) throw new ApiError("Voice replies are turned into text only when the backend is connected.");
      const form = new FormData();
      form.append("audio", audio);
      form.append("language", language);
      const token = await auth.getIdToken();
      const response = await fetch(`${API_BASE_URL}/voice/listen`, {
        method: "POST",
        body: form,
        ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      });
      if (!response.ok) throw new ApiError("The voice message could not be transcribed.", response.status);
      const raw = (await response.json()) as { text?: string; transcript?: string };
      return raw.text ?? raw.transcript ?? "";
    },
  },
};
