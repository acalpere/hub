import { describe, expect, it } from "vitest";
import { clock, examPlan } from "./exam";

const count = (plan: string[], key: string) => plan.filter((k) => k === key).length;

describe("examPlan", () => {
  it("reparteix les 75 preguntes pel pes oficial dels dominis", () => {
    const plan = examPlan(75);
    expect(plan).toHaveLength(75);
    expect([count(plan, "org"), count(plan, "nova"), count(plan, "millora"), count(plan, "migracio")]).toEqual([19, 22, 19, 15]);
  });
  it("els simulacres curts també tenen tots els dominis", () => {
    for (const total of [10, 25]) {
      const plan = examPlan(total);
      expect(plan).toHaveLength(total);
      for (const key of ["org", "nova", "millora", "migracio"]) expect(count(plan, key)).toBeGreaterThan(0);
    }
  });
});

describe("clock", () => {
  it("mostra minuts i segons, o hores i minuts", () => {
    expect(clock(75)).toBe("1:15");
    expect(clock(3 * 3600 + 5 * 60)).toBe("3 h 05 min");
  });
});
