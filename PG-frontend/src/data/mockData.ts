// Central demo dataset. Everything the app shows in demo mode comes from this file, so it can
// be swapped for real API responses without touching any screen. These are sample values for
// presentation only: they are not real weather forecasts or verified agronomic guidance.
import { addDays, format, subDays } from "date-fns";

import type {
  Advisory,
  BacktestPoint,
  Farm,
  FarmRun,
  FeedbackKind,
  ForecastDay,
  Prediction,
  RiskLevel,
  WeatherCondition,
} from "@/types";

export const DEMO_SOURCE_LABEL = "ICAR / KVK frost advisory (sample reference)";

const iso = (date: Date) => format(date, "yyyy-MM-dd");
const at = (date: Date, hours: number, minutes = 0) => {
  const d = new Date(date);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
};

function forecast(rows: [WeatherCondition, number, number, RiskLevel][]): ForecastDay[] {
  const today = new Date();
  return rows.map(([condition, minC, maxC, frostRisk], i) => ({
    date: iso(addDays(today, i + 1)),
    condition,
    minC,
    maxC,
    frostRisk,
  }));
}

export function potatoPrediction(): Prediction {
  return {
    riskLevel: "high",
    frostProbabilityPct: 85,
    minTempC: 2,
    dewPointC: 1,
    riskPeriod: "Tonight",
    status: "Action Required",
    factors: [
      {
        label: "Low minimum temperature",
        detail: "Forecast minimum of 2°C is close to the frost threshold.",
        impact: "high",
      },
      {
        label: "Dew point close to air temperature",
        detail: "Dew point of 1°C is within 1°C of the minimum, so frost can form on leaves.",
        impact: "high",
      },
      {
        label: "Low-lying field location",
        detail: "Cold air drains into low ground and settles overnight.",
        impact: "medium",
      },
      {
        label: "Potato crop at vegetative stage",
        detail: "Tender foliage is sensitive to frost at this stage.",
        impact: "medium",
      },
    ],
  };
}

export function wheatPrediction(): Prediction {
  return {
    riskLevel: "low",
    frostProbabilityPct: 12,
    minTempC: 6,
    dewPointC: 2,
    riskPeriod: "Tonight",
    status: "Monitoring",
    factors: [
      {
        label: "Minimum temperature above threshold",
        detail: "Forecast minimum of 6°C stays well above frost conditions.",
        impact: "low",
      },
      {
        label: "Light breeze and partial cloud",
        detail: "Air mixing and cloud cover limit overnight cooling.",
        impact: "low",
      },
      {
        label: "Wheat at tillering stage",
        detail: "The crop tolerates cool nights at this stage.",
        impact: "low",
      },
    ],
  };
}

export function potatoAdvisory(generatedAt = at(new Date(), 17, 40)): Advisory {
  return {
    id: "adv-green-valley",
    summary: "Protect the potato crop before nightfall: frost is likely in the low-lying section.",
    measures: [
      "Give a light irrigation in the evening so the soil holds warmth overnight.",
      "Cover the most exposed rows with straw mulch or crop covers where available.",
      "Create smoke along the field's windward edge late at night to slow heat loss.",
      "Inspect leaves at sunrise and report any damage through the Telegram reply.",
    ],
    source: DEMO_SOURCE_LABEL,
    generatedAt,
    agentExplanation:
      "Tonight the temperature at Green Valley Farm is expected to fall to about 2°C with the dew point at 1°C. The field is low-lying, so cold air collects there, and the potato plants are still in the vegetative stage with soft leaves. Together these make frost on the foliage likely, so protective action is recommended this evening.",
    alertText:
      "Frost warning for Green Valley Farm. Tonight the temperature may fall to 2 degrees. Your potato crop is at high risk. Please give a light irrigation this evening and cover exposed rows.",
    voiceStatus: "sent",
  };
}

export function wheatAdvisory(generatedAt = at(new Date(), 17, 42)): Advisory {
  return {
    id: "adv-sunrise-fields",
    summary: "No protective action needed tonight. Continue routine monitoring.",
    measures: [
      "Keep to the normal irrigation schedule.",
      "Check the evening update again tomorrow as temperatures are trending cooler.",
    ],
    source: DEMO_SOURCE_LABEL,
    generatedAt,
    agentExplanation:
      "Sunrise Fields is expected to stay near 6°C overnight with a light breeze and some cloud cover. Wheat at the tillering stage handles these conditions well, so the frost risk is low and no action is needed.",
    alertText:
      "Update for Sunrise Fields. Frost risk is low tonight. The temperature should stay near 6 degrees. No action is needed for your wheat crop.",
    voiceStatus: "sent",
  };
}

export function createInitialFarms(): Farm[] {
  return [
    {
      id: "farm-a",
      name: "Green Valley Farm",
      crop: "Potato",
      growthStage: "Vegetative stage",
      fieldType: "Low-lying field",
      village: "Jagraon, Ludhiana, Punjab",
      lat: 30.787,
      lng: 75.473,
      areaAcres: 6.5,
      weather: {
        temperatureC: 7,
        minC: 2,
        maxC: 16,
        humidityPct: 88,
        dewPointC: 1,
        windKph: 4,
        cloudCoverPct: 8,
        condition: "cold",
      },
      forecast: forecast([
        ["cold", 3, 15, "moderate"],
        ["sunny", 5, 18, "low"],
        ["cloudy", 6, 17, "low"],
        ["rainy", 8, 15, "low"],
        ["cold", 2, 14, "high"],
      ]),
      prediction: potatoPrediction(),
      advisory: potatoAdvisory(),
    },
    {
      id: "farm-b",
      name: "Sunrise Fields",
      crop: "Wheat",
      growthStage: "Tillering stage",
      fieldType: "Normal field",
      village: "Nilokheri, Karnal, Haryana",
      lat: 29.836,
      lng: 76.932,
      areaAcres: 11,
      weather: {
        temperatureC: 10,
        minC: 6,
        maxC: 19,
        humidityPct: 64,
        dewPointC: 2,
        windKph: 9,
        cloudCoverPct: 35,
        condition: "cloudy",
      },
      forecast: forecast([
        ["sunny", 6, 19, "low"],
        ["sunny", 7, 20, "low"],
        ["cloudy", 7, 18, "low"],
        ["rainy", 9, 16, "low"],
        ["cold", 4, 15, "moderate"],
      ]),
      prediction: wheatPrediction(),
      advisory: wheatAdvisory(),
    },
  ];
}

type RunSeed = {
  daysAgo: number;
  minC: number;
  dewPointC: number;
  humidityPct: number;
  windKph: number;
  condition: WeatherCondition;
  risk: RiskLevel;
  probability: number;
  delivery: "sent" | "failed";
  feedback?: [FeedbackKind, string];
  observation?: string;
};

const ADVISORY_BY_RISK: Record<RiskLevel, string> = {
  low: "No action needed. Routine monitoring continues.",
  moderate: "Light evening irrigation recommended for exposed rows.",
  high: "Irrigate in the evening and cover exposed rows before nightfall.",
  severe: "Irrigate, cover the crop and use smoke along field edges overnight.",
};

function buildRuns(farmId: string, seeds: RunSeed[]): FarmRun[] {
  const today = new Date();
  return seeds.map((s) => {
    const day = subDays(today, s.daysAgo);
    const run: FarmRun = {
      id: `${farmId}-${iso(day)}`,
      farmId,
      date: iso(day),
      weather: {
        minC: s.minC,
        dewPointC: s.dewPointC,
        humidityPct: s.humidityPct,
        windKph: s.windKph,
        condition: s.condition,
      },
      prediction: { riskLevel: s.risk, frostProbabilityPct: s.probability },
      alert: { sentAt: at(day, 17, 45), channel: "Telegram", status: s.delivery },
      advisory: { summary: ADVISORY_BY_RISK[s.risk], source: DEMO_SOURCE_LABEL, status: "generated" },
    };
    if (s.feedback) {
      run.feedback = { kind: s.feedback[0], note: s.feedback[1], receivedAt: at(addDays(day, 1), 7, 20) };
    }
    if (s.observation) run.observation = s.observation;
    return run;
  });
}

export function createInitialRuns(): FarmRun[] {
  return [
    ...buildRuns("farm-a", [
      { daysAgo: 1, minC: 3, dewPointC: 1, humidityPct: 84, windKph: 5, condition: "cold", risk: "moderate", probability: 58, delivery: "sent" },
      { daysAgo: 2, minC: 1, dewPointC: 0, humidityPct: 90, windKph: 3, condition: "cold", risk: "high", probability: 82, delivery: "sent", feedback: ["minor_damage", "Leaf tips blackened on the two lowest rows."], observation: "Minor leaf scorch in the lowest section; rest of the crop healthy." },
      { daysAgo: 3, minC: 6, dewPointC: 3, humidityPct: 70, windKph: 10, condition: "cloudy", risk: "low", probability: 14, delivery: "sent" },
      { daysAgo: 4, minC: 2, dewPointC: 1, humidityPct: 86, windKph: 4, condition: "cold", risk: "high", probability: 78, delivery: "sent", feedback: ["no_damage", "Irrigated in the evening. No damage seen."], observation: "Crop protected after evening irrigation." },
      { daysAgo: 5, minC: 7, dewPointC: 4, humidityPct: 66, windKph: 12, condition: "sunny", risk: "low", probability: 9, delivery: "sent" },
      { daysAgo: 6, minC: 4, dewPointC: 2, humidityPct: 80, windKph: 6, condition: "cold", risk: "moderate", probability: 46, delivery: "failed" },
    ]),
    ...buildRuns("farm-b", [
      { daysAgo: 1, minC: 6, dewPointC: 2, humidityPct: 62, windKph: 9, condition: "cloudy", risk: "low", probability: 11, delivery: "sent" },
      { daysAgo: 2, minC: 4, dewPointC: 2, humidityPct: 78, windKph: 5, condition: "cold", risk: "moderate", probability: 41, delivery: "sent", feedback: ["no_damage", "Wheat looks fine this morning."], observation: "No visible frost effect on wheat." },
      { daysAgo: 3, minC: 8, dewPointC: 4, humidityPct: 60, windKph: 11, condition: "sunny", risk: "low", probability: 6, delivery: "sent" },
      { daysAgo: 4, minC: 5, dewPointC: 2, humidityPct: 72, windKph: 7, condition: "cloudy", risk: "low", probability: 22, delivery: "sent" },
      { daysAgo: 5, minC: 9, dewPointC: 5, humidityPct: 58, windKph: 13, condition: "rainy", risk: "low", probability: 4, delivery: "sent" },
      { daysAgo: 6, minC: 6, dewPointC: 3, humidityPct: 68, windKph: 8, condition: "cloudy", risk: "low", probability: 15, delivery: "sent" },
    ]),
  ];
}

// Sample 14-day series for the backtesting chart (demo only, not measured performance).
const BACKTEST_SERIES: [predicted: number, observed: number, high: number, feedback: number][] = [
  [22, 0, 0, 1],
  [35, 0, 0, 2],
  [61, 50, 1, 2],
  [74, 50, 1, 2],
  [48, 0, 0, 1],
  [18, 0, 0, 1],
  [12, 0, 0, 2],
  [30, 0, 0, 1],
  [31, 0, 0, 0],
  [8, 0, 0, 1],
  [50, 0, 1, 2],
  [10, 0, 0, 0],
  [62, 50, 1, 2],
  [35, 0, 0, 0],
];

export function createBacktestPoints(): BacktestPoint[] {
  const today = new Date();
  return BACKTEST_SERIES.map(([predictedRiskPct, observedFrostPct, highRiskCount, feedbackCount], i) => ({
    date: iso(subDays(today, BACKTEST_SERIES.length - i)),
    predictedRiskPct,
    observedFrostPct,
    highRiskCount,
    feedbackCount,
  }));
}
