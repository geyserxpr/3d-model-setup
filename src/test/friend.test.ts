import { describe, expect, it } from "vitest";
import { circleBlocked } from "@/game/sim/collision";
import { DOORS } from "@/game/sim/door";
import { EXIT, EXIT_CLEARANCE, createFriend, friendLeaving, leave, skipFriend, stepFriend, visit } from "@/game/sim/friend";

// Where Elise stands when she comes in from the store.
const HOME = DOORS.store[0]!.to;

function arrived() {
  const f = createFriend();
  visit(f, HOME);
  skipFriend(f);
  return f;
}

describe("Aly leaving", () => {
  it("does not leave before she has walked over", () => {
    const f = createFriend();
    visit(f, HOME);
    expect(leave(f, HOME)).toBe(false);
    expect(f.phase).toBe("seated");
  });

  it("walks to the front door, keeping clear of Elise, and then is gone", () => {
    const f = arrived();
    expect(circleBlocked(f.x, f.z, 0.2, "living")).toBe(true); // she is in the way while she stands there
    const at = { x: f.x, z: f.z };
    expect(leave(f, HOME)).toBe(true);
    expect(friendLeaving(f)).toBe(true);
    expect(circleBlocked(at.x, at.z, 0.2, "living")).toBe(false);

    let closest = Infinity;
    for (let i = 0; i < 600 && f.phase === "leaving"; i++) {
      stepFriend(f, 1 / 60);
      closest = Math.min(closest, Math.hypot(f.x - HOME.x, f.z - HOME.z));
    }
    expect(f.phase).toBe("exiting");
    expect(closest).toBeGreaterThanOrEqual(EXIT_CLEARANCE);
    // At the front door: on the floor in front of it, within the doorway's reach.
    const door = DOORS.living[1]!.zone;
    expect(f.z).toBeCloseTo(EXIT.z);
    expect(f.z).toBeGreaterThanOrEqual(door.minZ);
    expect(f.z).toBeLessThanOrEqual(door.maxZ);
    expect(Math.abs(f.x - EXIT.x)).toBeLessThanOrEqual(EXIT.side);

    for (let i = 0; i < 60; i++) stepFriend(f, 1 / 60);
    expect(f.phase).toBe("gone");
    expect(friendLeaving(f)).toBe(false);
    expect(visit(f, HOME)).toBe(false); // she does not come back
  });

  it("uses the middle of the doorway when Elise is out of the way", () => {
    const f = arrived();
    leave(f, { x: 1.5, z: 0 });
    expect(f.path).toEqual([{ x: EXIT.x, z: EXIT.z }]);
  });
});
