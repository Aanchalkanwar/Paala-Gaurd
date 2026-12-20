// Shared domain types. The API layer maps backend responses onto these shapes,
// so screens never depend on whether data is live or demo.

export type RiskLevel = "low" | "moderate" | "high" | "severe";
export type DeliveryStatus = "sent" | "failed" | "pending";
export type WeatherCondition = "sunny" | "cloudy" | "rainy" | "cold";
export type DataSource = "mock" | "live";
export type FeedbackKind = "no_damage" | "minor_damage" | "severe_damage";
export type StepStatus = "completed" | "processing" | "failed" | "pending";

export interface WeatherSnapshot {
  temperatureC: number;
  minC: number;
  maxC: number;
  humidityPct: number;
  dewPointC: number;
  windKph: number;
  cloudCoverPct: number;
  condition: WeatherCondition;
}

export interface ForecastDay {
  date: string; // yyyy-MM-dd
  condition: WeatherCondition;
  minC: number;
  maxC: number;
  frostRisk: RiskLevel;
}

export interface RiskFactor {
  label: string;
  detail: string;
  impact: "high" | "medium" | "low";
}

/** Output of the prediction engine (numbers and factors only, no prose). */
export interface Prediction {
  riskLevel: RiskLevel;
  frostProbabilityPct: number;
  minTempC: number;
  dewPointC: number;
  riskPeriod: string;
  status: string;
  factors: RiskFactor[];
}

/** Output of the AI agent: explanation and crop advisory. */
export interface Advisory {
  id: string;
  summary: string;
  measures: string[];
  source: string;
  generatedAt: string; // ISO
  agentExplanation: string;
  alertText: string;
  audioUrl?: string;
  voiceStatus: DeliveryStatus;
}

export interface Farm {
  id: string;
  name: string;
  crop: string;
  growthStage: string;
  fieldType: string;
  village: string;
  lat: number;
  lng: number;
  areaAcres?: number;
  weather?: WeatherSnapshot;
  forecast?: ForecastDay[];
  prediction?: Prediction;
  advisory?: Advisory;
}

export interface FarmRun {
  id: string;
  farmId: string;
  date: string; // yyyy-MM-dd
  weather: {
    minC: number;
    dewPointC: number;
    humidityPct: number;
    windKph: number;
    condition: WeatherCondition;
  };
  prediction: { riskLevel: RiskLevel; frostProbabilityPct: number };
  alert?: { sentAt: string; channel: string; status: DeliveryStatus };
  advisory?: { summary: string; source: string; status: "generated" | "pending" };
  feedback?: { kind: FeedbackKind; receivedAt: string; note: string };
  observation?: string;
}

export interface BacktestPoint {
  date: string;
  predictedRiskPct: number;
  observedFrostPct: number;
  highRiskCount: number;
  feedbackCount: number;
}

export interface BacktestResult {
  source: DataSource;
  totalFarms: number;
  points: BacktestPoint[];
  /** Only present when the backend returns performance metrics. */
  metrics?: { label: string; value: string }[];
}

export interface TimelineStep {
  id: string;
  label: string;
  status: StepStatus;
  detail?: string;
}

export interface EveningSimulationResult {
  date: string;
  source: DataSource;
  steps: TimelineStep[];
  predictions: {
    farmId: string;
    farmName: string;
    crop: string;
    riskLevel: RiskLevel;
    frostProbabilityPct: number;
    minTempC: number;
  }[];
  advisories: { farmId: string; farmName: string; summary: string; source: string }[];
  notifications: { farmId: string; farmName: string; channel: string; status: DeliveryStatus }[];
}

export interface ReplyResult {
  source: DataSource;
  farmId: string;
  farmName: string;
  feedback: FeedbackKind;
  observation: string;
  memoryStatus: string;
}

export type AgentAction = "evening" | "morning" | "resume";

export interface AgentActionResult {
  source: DataSource;
  action: AgentAction;
  message: string;
  /** Raw backend response, shown as-is when connected. */
  payload?: unknown;
}

export interface NewFarmInput {
  name: string;
  crop: string;
  growthStage: string;
  fieldType: string;
  village: string;
  lat: number;
  lng: number;
}

export interface AuthUser {
  name: string;
  email: string;
}
