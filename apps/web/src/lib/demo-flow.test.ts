import { describe, expect, it } from "vitest";
import {
  DEMO_FLOW_STEPS,
  DEMO_PASSWORD,
  getDemoStepByNumber,
  getDemoStepByRole,
  getNextDemoStep,
  getPreviousDemoStep,
} from "./demo-flow";

describe("demo-flow pipeline", () => {
  it("orders the 4 presentation steps from customer -> specialist -> shop -> admin", () => {
    expect(DEMO_FLOW_STEPS.map((s) => s.role)).toEqual([
      "customer",
      "specialist",
      "shop",
      "admin",
    ]);
    expect(DEMO_FLOW_STEPS.map((s) => s.stepNumber)).toEqual([1, 2, 3, 4]);
    expect(DEMO_FLOW_STEPS.map((s) => s.primaryRoute)).toEqual([
      "/app",
      "/specialist",
      "/shop",
      "/admin",
    ]);
  });

  it("assigns dedicated new demo emails and shared password for all 4 roles", () => {
    const emails = DEMO_FLOW_STEPS.map((s) => s.account.email);
    expect(new Set(emails).size).toBe(4);
    expect(emails).toEqual([
      "nguoidung.demo@laviem.vn",
      "bacsi.demo@laviem.vn",
      "nguoiban.demo@laviem.vn",
      "admin.demo@laviem.vn",
    ]);
    for (const step of DEMO_FLOW_STEPS) {
      expect(step.account.password).toBe(DEMO_PASSWORD);
      expect(step.subRoutes.length).toBeGreaterThan(0);
      expect(step.checklist.length).toBeGreaterThan(0);
    }
  });

  it("resolves step lookups and next/previous navigation cleanly", () => {
    expect(getDemoStepByRole("specialist").stepNumber).toBe(2);
    expect(getDemoStepByNumber(3).role).toBe("shop");
    expect(getNextDemoStep(1)?.role).toBe("specialist");
    expect(getNextDemoStep(2)?.role).toBe("shop");
    expect(getNextDemoStep(3)?.role).toBe("admin");
    expect(getNextDemoStep(4)).toBeNull();
    expect(getPreviousDemoStep(1)).toBeNull();
    expect(getPreviousDemoStep(4)?.role).toBe("shop");
  });
});
