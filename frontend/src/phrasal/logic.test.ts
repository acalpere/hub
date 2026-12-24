import { describe, expect, it } from "vitest";
import type { PhrasalCard, PhrasalVerb } from "../api";
import { checkGap, heardVerb, optionsFor, sessionFor, stateOf, talkVerbs, today } from "./logic";

const verb = (name: string, type: PhrasalVerb["type"], forms: string[], card: Partial<PhrasalCard> | null = null): PhrasalVerb => ({
  key: name.replace(/ /g, "-"), verb: name, forms, group: "up", type, meaning: `significat de ${name}`, own: false,
  examples: [{ en: "Can you [pick] me [up] at eight?", ca: "Em pots venir a buscar a les vuit?" }],
  card: card && { box: 0, due: "2026-01-10", seen: 0, started: null, ...card },
});
const pickUp = verb("pick up", "S", ["pick", "picks", "picked", "picking"]);
const lookAfter = verb("look after", "N", ["look", "looks", "looked", "looking"]);
const forward = verb("look forward to", "N", ["look", "looks", "looked", "looking"]);

describe("phrasal verbs", () => {
  it("troba el verb en qualsevol temps i amb l'objecte al mig", () => {
    expect(heardVerb(pickUp, "She picked the kids up at five.")).toBe("ok");
    expect(heardVerb(pickUp, "I'll pick up the parcel")).toBe("ok");
    expect(heardVerb(forward, "I’m looking forward to it")).toBe("ok");
    expect(heardVerb(pickUp, "I will collect you")).toBe("no");
    expect(heardVerb(pickUp, "pick one of the very best ones up")).toBe("no");
  });
  it("avisa quan el pronom o l'objecte no van on toca", () => {
    expect(heardVerb(pickUp, "Can you pick up me?")).toBe("order");
    expect(heardVerb(pickUp, "I picked up it was late")).toBe("ok");
    expect(heardVerb(lookAfter, "I look the cat after")).toBe("order");
    expect(heardVerb(lookAfter, "I look after it")).toBe("ok");
  });
  it("al buit vol la forma exacta", () => {
    const example = pickUp.examples[0]!;
    expect(checkGap(pickUp, example, " Pick up ")).toBe("ok");
    expect(checkGap(pickUp, example, "can you pick me up at eight")).toBe("ok");
    expect(checkGap(pickUp, example, "picked up")).toBe("form");
    expect(checkGap(pickUp, example, "take up")).toBe("no");
  });
  it("la sessió porta els repassos vençuts i només cinc de nous al dia", () => {
    const day = "2026-01-10";
    const fresh = Array.from({ length: 8 }, (_, i) => verb(`nou ${i}`, "I", ["nou"]));
    const late = verb("late up", "I", ["late"], { box: 2, seen: 2, due: "2026-01-08" });
    const later = verb("later up", "I", ["later"], { box: 2, seen: 2, due: "2026-01-12" });
    const unknown = verb("no up", "I", ["no"], { box: 0 });
    const known = verb("si up", "I", ["si"], { box: 4, due: "2026-01-26" });
    const all = [...fresh, later, late, unknown, known];
    expect(sessionFor(all, day).map((v) => v.verb)).toEqual(["late up", "no up", "nou 0", "nou 1", "nou 2", "nou 3"]);
    const done = [...all, ...Array.from({ length: 5 }, (_, i) => verb(`fet ${i}`, "I", ["fet"], { box: 1, seen: 1, started: day, due: "2026-01-11" }))];
    expect(sessionFor(done, day).map((v) => v.verb)).toEqual(["late up"]);
    expect(sessionFor(done, day, 5)).toHaveLength(6);
    expect([stateOf(known), stateOf(unknown), stateOf(fresh[0]!)]).toEqual(["sabut", "aprenent", "nou"]);
    expect(talkVerbs(all, 3).map((v) => v.verb)).toEqual(["later up", "late up", "no up"]);
  });
  it("sempre hi ha el significat bo entre les opcions, sense repetir", () => {
    const all = [pickUp, lookAfter, forward, verb("a up", "I", ["a"]), verb("b up", "I", ["b"])];
    const options = optionsFor(pickUp, all);
    expect(options).toContain(pickUp);
    expect(new Set(options).size).toBe(4);
  });
  it("avui és el dia de l'aparell", () => expect(today(new Date(2026, 0, 5, 23, 50))).toBe("2026-01-05"));
});
