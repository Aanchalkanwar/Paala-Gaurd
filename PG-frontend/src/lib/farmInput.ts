// Checks the "Add farm" form before it is sent to POST /agent/onboard.
import type { NewFarmInput } from "@/types";

export const FIELD_TYPES = ["Low-lying field", "Normal field", "Elevated field"] as const;

export interface FarmFormValues {
  name: string;
  crop: string;
  growthStage: string;
  fieldType: string;
  village: string;
  lat: string;
  lng: string;
}

export type FarmFormResult = { ok: true; input: NewFarmInput } | { ok: false; error: string };

const MAX_TEXT = 80;

function coordinate(raw: string, limit: number): number | undefined {
  if (!raw.trim()) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) && Math.abs(value) <= limit ? value : undefined;
}

export function parseFarmForm(values: FarmFormValues): FarmFormResult {
  const text: [string, string][] = [
    ["Farm name", values.name],
    ["Crop", values.crop],
    ["Growth stage", values.growthStage],
    ["Field type", values.fieldType],
    ["Village", values.village],
  ];
  for (const [label, raw] of text) {
    const value = raw.trim();
    if (!value) return { ok: false, error: `${label} is required.` };
    if (value.length > MAX_TEXT) return { ok: false, error: `${label} must be ${MAX_TEXT} characters or fewer.` };
  }
  const lat = coordinate(values.lat, 90);
  if (lat === undefined) return { ok: false, error: "Latitude must be a number between -90 and 90." };
  const lng = coordinate(values.lng, 180);
  if (lng === undefined) return { ok: false, error: "Longitude must be a number between -180 and 180." };
  return {
    ok: true,
    input: {
      name: values.name.trim(),
      crop: values.crop.trim(),
      growthStage: values.growthStage.trim(),
      fieldType: values.fieldType.trim(),
      village: values.village.trim(),
      lat,
      lng,
    },
  };
}
