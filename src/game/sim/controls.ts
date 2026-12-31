/** Which keys walk her: W A S D, or the arrow keys. Picked in Options on the title screen. */
export const CONTROL_SCHEMES = [
  { id: "wasd", name: "W A S D" },
  { id: "arrows", name: "Arrow keys" },
] as const;
export type ControlScheme = (typeof CONTROL_SCHEMES)[number]["id"];
export const DEFAULT_CONTROLS: ControlScheme = "wasd";
/** Where the choice is kept in the browser's localStorage. */
export const CONTROLS_KEY = "elise-quest:controls";

const KEYS: Record<ControlScheme, { up: string; down: string; left: string; right: string }> = {
  wasd: { up: "KeyW", down: "KeyS", left: "KeyA", right: "KeyD" },
  arrows: { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" },
};

/** Stored text as a scheme; anything else gives the default. */
export function parseControls(text: string | null): ControlScheme {
  return CONTROL_SCHEMES.find((s) => s.id === text)?.id ?? DEFAULT_CONTROLS;
}

/** The walking axes from the keys held down: only the picked scheme's keys count. */
export function moveAxes(held: ReadonlySet<string>, scheme: ControlScheme): { fwd: number; strafe: number } {
  const k = KEYS[scheme];
  return {
    fwd: (held.has(k.up) ? 1 : 0) - (held.has(k.down) ? 1 : 0),
    strafe: (held.has(k.right) ? 1 : 0) - (held.has(k.left) ? 1 : 0),
  };
}
