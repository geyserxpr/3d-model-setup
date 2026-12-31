import { describe, expect, it } from "vitest";
import { LOWEST_QUALITY, createQuality, shadingOn, stepQuality } from "@/game/sim/quality";

const run = (q: ReturnType<typeof createQuality>, frameMs: number, seconds: number) => {
  for (let t = 0; t < seconds * 1000; t += frameMs) stepQuality(q, frameMs / 1000);
};

describe("picture quality", () => {
  it("stays at full quality while frames are smooth", () => {
    const q = createQuality();
    run(q, 16.7, 60);
    expect(q.level).toBe(0);
  });

  it("steps down while frames stay slow, and keeps a step that helps", () => {
    const q = createQuality();
    run(q, 40, 5);
    expect(q.level).toBe(1);
    run(q, 15, 30);
    expect(q.level).toBe(1);
    expect(q.settled).toBe(false);
  });

  it("gives the look back when a step does not help, then stops changing", () => {
    const q = createQuality();
    run(q, 33.3, 120); // a screen held at 30 frames a second
    expect(q.level).toBe(0);
    expect(q.settled).toBe(true);
  });

  it("ignores a hidden tab's long frame and a short hitch", () => {
    const q = createQuality();
    run(q, 16.7, 3);
    stepQuality(q, 1.5);
    for (let i = 0; i < 5; i++) stepQuality(q, 0.2);
    run(q, 16.7, 10);
    expect(q.level).toBe(0);
  });

  it("drops the soft shading only at the last level", () => {
    const q = createQuality();
    let ms = 60;
    for (let i = 0; i < 5000 && q.level < LOWEST_QUALITY; i++) {
      if (stepQuality(q, ms / 1000)) ms *= 0.8; // each step helps
    }
    expect(q.level).toBe(LOWEST_QUALITY);
    expect(shadingOn(LOWEST_QUALITY - 1)).toBe(true);
    expect(shadingOn(LOWEST_QUALITY)).toBe(false);
  });
});
