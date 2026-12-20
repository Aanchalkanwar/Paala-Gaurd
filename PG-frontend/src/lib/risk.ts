import type { DeliveryStatus, FeedbackKind, RiskLevel } from "@/types";

export type RiskTone = "danger" | "warning" | "safe";

/** Colour rule: high and severe are red, moderate is orange, low is green. */
export function riskTone(level: RiskLevel): RiskTone {
  if (level === "high" || level === "severe") return "danger";
  if (level === "moderate") return "warning";
  return "safe";
}

export const RISK_LABEL: Record<RiskLevel, string> = {
  low: "Low",
  moderate: "Moderate",
  high: "High",
  severe: "Severe",
};

export const RISK_ORDER: Record<RiskLevel, number> = { low: 0, moderate: 1, high: 2, severe: 3 };

/** A farm counts as "at risk" from moderate upwards. */
export function isAtRisk(level: RiskLevel | undefined): boolean {
  return level !== undefined && RISK_ORDER[level] >= RISK_ORDER.moderate;
}

export const TONE_CLASSES: Record<RiskTone, { badge: string; dot: string; text: string; soft: string }> = {
  danger: {
    badge: "bg-danger-soft text-danger-ink border-danger/25",
    dot: "bg-danger",
    text: "text-danger-ink",
    soft: "bg-danger-soft",
  },
  warning: {
    badge: "bg-warning-soft text-warning-ink border-warning/35",
    dot: "bg-warning",
    text: "text-warning-ink",
    soft: "bg-warning-soft",
  },
  safe: {
    badge: "bg-leaf-soft text-forest border-leaf/30",
    dot: "bg-leaf",
    text: "text-forest",
    soft: "bg-leaf-soft",
  },
};

/** CSS variable used for map markers and gauges. */
export const TONE_VAR: Record<RiskTone, string> = {
  danger: "var(--danger)",
  warning: "var(--warning)",
  safe: "var(--leaf)",
};

export const DELIVERY_TONE: Record<DeliveryStatus, RiskTone> = {
  sent: "safe",
  failed: "danger",
  pending: "warning",
};

export const DELIVERY_LABEL: Record<DeliveryStatus, string> = {
  sent: "Sent",
  failed: "Failed",
  pending: "Pending",
};

export const FEEDBACK_LABEL: Record<FeedbackKind, string> = {
  no_damage: "No frost damage",
  minor_damage: "Minor frost damage",
  severe_damage: "Severe frost damage",
};

export const FEEDBACK_TONE: Record<FeedbackKind, RiskTone> = {
  no_damage: "safe",
  minor_damage: "warning",
  severe_damage: "danger",
};
