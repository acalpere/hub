import { describe, expect, it } from "vitest";
import type { AwsCosts, CostLine } from "./api";
import { bill, byService, dollars, months, serviceName, ticks, usageName } from "./costs";

const line = (project: string, service: string, usage: string, amount: number): CostLine => ({ month: "2026-12-01", project, service, usage, dollars: amount, deduced: false });
const costs = {
  lines: [],
  charges: [
    { month: "2026-10-01", kind: "Usage", dollars: 5 }, { month: "2026-10-01", kind: "Credit", dollars: -4.9 }, { month: "2026-10-01", kind: "Bundled Discount", dollars: -0.1 },
    { month: "2026-10-01", kind: "Other", dollars: 10 }, { month: "2026-10-01", kind: "Tax", dollars: 2.1 }, { month: "2026-12-01", kind: "Usage", dollars: 1 },
  ],
} as unknown as AwsCosts;

describe("costos d'AWS", () => {
  it("separa el consum, els crèdits i els impostos del que es paga", () => {
    const october = bill(costs, "2026-10-01");
    expect(october.used).toBeCloseTo(15);
    expect(october.credits).toBeCloseTo(-5);
    expect(october.tax).toBeCloseTo(2.1);
    expect(october.toPay).toBeCloseTo(12.1);
    expect(months(costs)).toEqual(["2026-10-01", "2026-12-01"]);
  });

  it("agrupa cada servei amb els seus conceptes i projectes, del més car al més barat", () => {
    const rows = byService(
      [line("acalpere", "Amazon Route 53", "HostedZone", 0.5), line("", "Amazon Route 53", "HostedZone", 2), line("", "Amazon Route 53", "DNS-Queries", 0.03), line("", "Amazon SageMaker", "EU-Train:ml.g5.xlarge", 9)],
      ["acalpere", ""],
    );
    expect(rows.map((r) => r.service)).toEqual(["Amazon SageMaker", "Amazon Route 53"]);
    expect(rows[1]?.parts).toEqual([{ name: "Zones: 0,50 $ al mes per domini", dollars: 2.5 }, { name: "Consultes DNS", dollars: 0.03 }]);
    expect(rows[1]?.projects.map((p) => p.key)).toEqual(["acalpere", ""]);
  });

  it("diu els noms d'AWS de manera planera", () => {
    expect(serviceName("Claude Sonnet 4.6 (Amazon Bedrock Edition)").name).toBe("Claude Sonnet 4.6");
    expect(serviceName("Amazon Kendra").name).toBe("Kendra");
    expect(usageName("EUC1-MP:EUC1_InputTokenCount-Units")).toBe("Text que llegeix el model · Frankfurt");
    expect(usageName("EU-MP:EU_CacheReadInputTokenCount-Units")).toBe("Text reaprofitat (memòria cau) · Irlanda");
    expect(usageName("EU-Gemma-3-12B-IT-output-tokens")).toBe("Gemma-3-12B-IT: text que escriu · Irlanda");
    expect(usageName("Cosa-Nova")).toBe("Cosa-Nova");
  });

  it("no ensenya mai «-0,00» i avisa del que és massa petit", () => {
    expect(dollars(-0.00001)).toBe("0,00 $");
    expect(dollars(0.003)).toBe("< 0,01 $");
    expect(dollars(18.2393)).toBe("18,24 $");
  });

  it("posa marques rodones a l'eix", () => {
    expect(ticks(35.5)).toEqual([0, 10, 20, 30, 40]);
    expect(ticks(0.3)).toEqual([0, 0.1, 0.2, 0.3]);
  });
});
