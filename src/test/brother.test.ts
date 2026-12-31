import { describe, expect, it } from "vitest";
import { circleBlocked } from "@/game/sim/collision";
import {
  BROTHER_ENTRY,
  BROTHER_GAP,
  BROTHER_RADIUS,
  HUG_DISTANCE,
  HUG_RUN_END,
  HUG_RUN_START,
  createBrother,
  hugStage,
  onRunLine,
  settleAfterHug,
} from "@/game/sim/brother";
import { PLAYER_RADIUS, createPlayer, stepPlayer } from "@/game/sim/player";
import { DOORBELL_LINES, HUG_SECONDS, TIDY_PATH, advanceDialogue, createStory, skipHug, stepHug } from "@/game/sim/story";

const end = TIDY_PATH[TIDY_PATH.length - 1]!;

describe("her little brother runs up to her", () => {
  it("plays the clip once her line about the doorbell is over, for 4.083 seconds", () => {
    const s = createStory();
    expect(stepHug(s, 10)).toBe(false);
    s.script = DOORBELL_LINES;
    s.line = 0;
    advanceDialogue(s);
    expect(s.hug.phase).toBe("playing");
    expect(HUG_SECONDS).toBe(4.083);
    expect(stepHug(s, 4)).toBe(false);
    expect(stepHug(s, 0.1)).toBe(true);
    expect(s.hug.phase).toBe("done");
    expect(stepHug(s, 1)).toBe(false);
  });

  it("can be skipped", () => {
    const s = createStory();
    expect(skipHug(s)).toBe(false);
    s.script = DOORBELL_LINES;
    s.line = 0;
    advanceDialogue(s);
    expect(skipHug(s)).toBe(true);
    expect(stepHug(s, 0)).toBe(true);
  });

  it("starts his run on the floor just inside the front door, when she stands at the end of her walk", () => {
    expect(Math.hypot(BROTHER_ENTRY.x - end.x, BROTHER_ENTRY.z - end.z)).toBeCloseTo(HUG_DISTANCE, 1);
    const stage = hugStage(end);
    const start = onRunLine(stage, HUG_RUN_START);
    expect(start.x).toBeCloseTo(BROTHER_ENTRY.x, 1);
    expect(start.z).toBeCloseTo(BROTHER_ENTRY.z, 1);
    expect(circleBlocked(start.x, start.z, BROTHER_RADIUS, "living")).toBe(false);
  });

  it("runs over free floor all the way to her", () => {
    const stage = hugStage(end);
    for (let along = HUG_RUN_START; along >= HUG_RUN_END; along -= 0.02) {
      const at = onRunLine(stage, along);
      expect(circleBlocked(at.x, at.z, BROTHER_RADIUS, "living")).toBe(false);
    }
  });

  it("leaves him in front of her afterwards, facing her, and she can walk away", () => {
    const p = { ...createPlayer(), room: "living" as const, x: end.x, z: end.z, yaw: 0 };
    const b = createBrother();
    const stage = hugStage(p);
    settleAfterHug(b, p, stage);
    expect(b.phase).toBe("here");
    expect(Math.hypot(b.x - p.x, b.z - p.z)).toBeCloseTo(BROTHER_GAP, 5);
    // he is on the door's side of her, and each looks at the other (she a little to one side, as in the clip)
    expect(b.z).toBeGreaterThan(p.z);
    const toHim = Math.atan2(b.x - p.x, b.z - p.z);
    expect(Math.abs(Math.atan2(Math.sin(p.yaw - toHim), Math.cos(p.yaw - toHim)))).toBeLessThan(0.3);
    expect(Math.cos(b.yaw - (toHim + Math.PI))).toBeCloseTo(1, 5);
    // he is in the way, she is not stuck
    expect(circleBlocked(b.x, b.z, PLAYER_RADIUS, "living")).toBe(true);
    expect(circleBlocked(p.x, p.z, PLAYER_RADIUS, "living")).toBe(false);
    const before = p.z;
    for (let i = 0; i < 60; i++) stepPlayer(p, { fwd: 1, strafe: 0 }, 0, 1 / 60); // away from the door
    expect(p.z).toBeLessThan(before - 0.5);
  });
});
