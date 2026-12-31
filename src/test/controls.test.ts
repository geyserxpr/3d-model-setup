import { describe, expect, it } from "vitest";
import { DEFAULT_CONTROLS, moveAxes, parseControls } from "@/game/sim/controls";

describe("movement keys", () => {
  it("W A S D walks her only when W A S D is picked", () => {
    const held = new Set(["KeyW", "KeyD"]);
    expect(moveAxes(held, "wasd")).toEqual({ fwd: 1, strafe: 1 });
    expect(moveAxes(held, "arrows")).toEqual({ fwd: 0, strafe: 0 });
  });

  it("the arrow keys walk her only when the arrow keys are picked", () => {
    const held = new Set(["ArrowDown", "ArrowLeft"]);
    expect(moveAxes(held, "arrows")).toEqual({ fwd: -1, strafe: -1 });
    expect(moveAxes(held, "wasd")).toEqual({ fwd: 0, strafe: 0 });
  });

  it("starts on W A S D and ignores a stored value it does not know", () => {
    expect(DEFAULT_CONTROLS).toBe("wasd");
    expect(parseControls(null)).toBe("wasd");
    expect(parseControls("joystick")).toBe("wasd");
    expect(parseControls("arrows")).toBe("arrows");
  });
});
