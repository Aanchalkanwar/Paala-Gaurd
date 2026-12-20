import { describe, expect, it } from "vitest";

import { isAtRisk, riskTone } from "@/lib/risk";
import { createInitialFarms } from "@/data/mockData";

describe("frost risk colour rule", () => {
  it("shows high and severe risk in red", () => {
    expect(riskTone("high")).toBe("danger");
    expect(riskTone("severe")).toBe("danger");
  });

  it("shows moderate risk in orange", () => {
    expect(riskTone("moderate")).toBe("warning");
  });

  it("shows low risk in green", () => {
    expect(riskTone("low")).toBe("safe");
  });

  it("counts farms as at risk from moderate upwards", () => {
    expect(isAtRisk("low")).toBe(false);
    expect(isAtRisk("moderate")).toBe(true);
    expect(isAtRisk("high")).toBe(true);
  });
});

describe("demo scenario", () => {
  it("starts with a high-risk potato farm and a low-risk wheat farm", () => {
    const farms = createInitialFarms();
    expect(farms).toHaveLength(2);
    expect(farms[0]?.name).toBe("Green Valley Farm");
    expect(farms[0]?.crop).toBe("Potato");
    expect(farms[0]?.prediction?.riskLevel).toBe("high");
    expect(farms[0]?.prediction?.minTempC).toBe(2);
    expect(farms[0]?.prediction?.frostProbabilityPct).toBe(85);
    expect(farms[1]?.name).toBe("Sunrise Fields");
    expect(farms[1]?.crop).toBe("Wheat");
    expect(farms[1]?.prediction?.riskLevel).toBe("low");
  });
});
