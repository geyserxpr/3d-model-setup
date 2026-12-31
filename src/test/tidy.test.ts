import { describe, expect, it } from "vitest";
import { circleBlocked } from "@/game/sim/collision";
import { DOORS } from "@/game/sim/door";
import { ARRIVE_DISTANCE, PLAYER_RADIUS, createPlayer, turnToward, walkAlong } from "@/game/sim/player";
import {
  DOORBELL_SECONDS,
  MOM_LINES,
  TIDY_PATH,
  TIDY_WALK_SECONDS,
  advanceDialogue,
  createStory,
  currentLine,
  startTidy,
  stepTidy,
  tidyBusy,
} from "@/game/sim/story";

const DT = 1 / 60;
/** A story where her mom has just hung up. */
function hungUp() {
  const s = createStory();
  s.script = MOM_LINES;
  s.line = MOM_LINES.length - 1;
  s.phone = { phase: "talking", t: 0 };
  advanceDialogue(s);
  return s;
}

describe("after mom hangs up", () => {
  it("does not start before the call is over, or while a line is on screen", () => {
    const s = createStory();
    advanceDialogue(s);
    advanceDialogue(s);
    expect(startTidy(s)).toBe(false);
    expect(tidyBusy(s)).toBe(false);
  });

  it("has her say she should tidy up as she sets off, once", () => {
    const s = hungUp();
    expect(s.phone.phase).toBe("done");
    expect(startTidy(s)).toBe(true);
    expect(currentLine(s)).toEqual({ speaker: "Elise", text: "Ugh, guess I should tidy up-" });
    expect(s.tidy.phase).toBe("walking");
    expect(tidyBusy(s)).toBe(true);
    expect(startTidy(s)).toBe(false);
  });

  it("keeps her walking when the line is closed with a press", () => {
    const s = hungUp();
    startTidy(s);
    advanceDialogue(s);
    expect(currentLine(s)).toBeNull();
    expect(s.tidy.phase).toBe("walking");
    expect(startTidy(s)).toBe(false);
  });

  it("rings the doorbell after the walk, cutting her line short, then she says he is already here", () => {
    const s = hungUp();
    startTidy(s);
    expect(stepTidy(s, TIDY_WALK_SECONDS - 0.1)).toBeNull();
    expect(stepTidy(s, 0.1)).toBe("bell");
    expect(s.tidy.phase).toBe("bell");
    expect(currentLine(s)).toBeNull();
    expect(stepTidy(s, DOORBELL_SECONDS - 0.1)).toBeNull();
    expect(stepTidy(s, 0.1)).toBe("talk");
    expect(currentLine(s)).toEqual({ speaker: "Elise", text: "Shit, he's already here." });
    expect(tidyBusy(s)).toBe(true);
    advanceDialogue(s);
    expect(currentLine(s)).toBeNull();
    expect(s.tidy.phase).toBe("done");
    expect(tidyBusy(s)).toBe(false);
    expect(stepTidy(s, 10)).toBeNull();
  });

  it("walks her from the front door towards the other side of the room, clear of the furniture", () => {
    const from = DOORS.store[0]!.to; // where she came in from the store
    const p = { ...createPlayer(), room: "living" as const, x: from.x, z: from.z, yaw: from.yaw };
    const path = TIDY_PATH.map((point) => ({ ...point }));
    for (let t = 0; t < TIDY_WALK_SECONDS; t += DT) {
      walkAlong(p, path, DT);
      expect(circleBlocked(p.x, p.z, PLAYER_RADIUS, "living")).toBe(false);
    }
    // she has reached the end of her way, well away from the door (towards -Z), before the bell
    const end = TIDY_PATH[TIDY_PATH.length - 1]!;
    expect(Math.hypot(p.x - end.x, p.z - end.z)).toBeLessThanOrEqual(ARRIVE_DISTANCE);
    expect(p.z).toBeLessThan(from.z - 3.5);
    expect(p.moving).toBe(false);
    expect(Math.cos(p.yaw)).toBeLessThan(-0.9); // facing away from the door
  });

  it("stops at the end of a path, and turns to face the front door at the bell", () => {
    const p = { ...createPlayer(), room: "living" as const, x: -1.35, z: 2, yaw: Math.PI };
    const path = [{ x: -1.35, z: 1.9 }];
    for (let i = 0; i < 60; i++) walkAlong(p, path, DT);
    expect(path).toEqual([]);
    expect(p.moving).toBe(false);
    expect(Math.abs(p.z - 1.9)).toBeLessThanOrEqual(ARRIVE_DISTANCE);
    const stopped = p.z;
    const door = DOORS.living[1]!.icon;
    for (let i = 0; i < 120; i++) turnToward(p, door, DT);
    expect(p.yaw - Math.atan2(door.x - p.x, door.z - p.z)).toBeCloseTo(0, 2);
    expect(p.z).toBe(stopped);
  });
});
