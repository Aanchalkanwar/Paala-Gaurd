import { describe, expect, it } from "vitest";

import { parseFarmForm, type FarmFormValues } from "@/lib/farmInput";

const valid: FarmFormValues = {
  name: " Hill View Farm ",
  crop: "Mustard",
  growthStage: "Flowering",
  fieldType: "Low-lying field",
  village: "Karnal, Haryana",
  lat: "29.69",
  lng: "76.99",
};

describe("add farm form rule", () => {
  it("accepts a complete farm and trims the text", () => {
    const result = parseFarmForm(valid);
    expect(result).toEqual({ ok: true, input: { ...valid, name: "Hill View Farm", lat: 29.69, lng: 76.99 } });
  });

  it("rejects a farm without a name", () => {
    expect(parseFarmForm({ ...valid, name: "   " })).toEqual({ ok: false, error: "Farm name is required." });
  });

  it("rejects coordinates that are missing or off the map", () => {
    expect(parseFarmForm({ ...valid, lat: "" }).ok).toBe(false);
    expect(parseFarmForm({ ...valid, lat: "91" }).ok).toBe(false);
    expect(parseFarmForm({ ...valid, lng: "abc" }).ok).toBe(false);
    expect(parseFarmForm({ ...valid, lng: "-181" }).ok).toBe(false);
  });
});
