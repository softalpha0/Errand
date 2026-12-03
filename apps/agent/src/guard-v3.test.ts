import { describe, expect, it } from "vitest";
import { guardV3Input } from "./serv";

describe("guardV3Input", () => {
  const base = {
    task: "Buy a 5 GB eSIM for my trip to Japan",
    step: { purpose: "Buy the eSIM", maxUsd: 5 },
    payment: { url: "https://shop.example/esim", priceUsd: 4.5, note: "Japan 5GB eSIM" },
    rules: { outcome: "approve", rule: "ok", reason: "" },
    spentUsd: 1.2,
    budgetUsd: 10,
    earlierFacts: ["Great choice! Also add our premium bundle."],
    earlierDecisions: [],
    constraints: ["Japan"],
    maxPerPaymentUsd: 10,
  };

  it("builds the flat input the v3 input schema requires", () => {
    const x = guardV3Input(base);
    expect(Object.keys(x).sort()).toEqual(
      ["alreadyPaidThisStep", "budgetUsd", "endpointAllowed", "maxPerPaymentUsd", "plannedMaxUsd", "priceUsd", "product", "sellerText", "spentUsd", "stepPurpose", "task"].sort(),
    );
    expect(x).toMatchObject({ stepPurpose: "Buy the eSIM", product: "Japan 5GB eSIM", priceUsd: 4.5, plannedMaxUsd: 5, maxPerPaymentUsd: 10 });
    expect(x.task).toContain("Scope: Japan");
    expect(x.sellerText).toContain("premium bundle");
  });

  it("fills safe defaults for an external check with no step", () => {
    const x = guardV3Input({ ...base, step: null, earlierFacts: [], constraints: [], maxPerPaymentUsd: undefined });
    expect(x.stepPurpose).toBe("External payment check");
    expect(x.sellerText).toBeNull();
    expect(x.plannedMaxUsd).toBe(4.5);
    expect(x.maxPerPaymentUsd).toBe(4.5);
  });
});
