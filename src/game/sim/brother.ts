import { standIn, type RoomId } from "./collision";

/** Elise's little brother: he runs in at the front door and up to her (the clip "Run Up and Hug"), then stays. */
export const BROTHER_ROOM: RoomId = "living";
/** The clip is drawn at Elise's size: her model is 1 unit tall in its file and 1.65 m in the game. */
export const HUG_SCALE = 1.65;
// Measured in the clip, in its own units: Elise stands at its origin, he starts this far from
// her along +X and ends this far from her. She faces him, turned a little towards +Z.
export const HUG_RUN_START = 2.387;
export const HUG_RUN_END = 0.187;
export const HUG_ELISE_FACING = { x: 0.97, z: 0.23 };
/** Where he starts his run: on the floor just inside the front door. */
export const BROTHER_ENTRY = { x: -0.89, z: 5.05 };
/** How far Elise has to stand from the door for his run to start right at it. */
export const HUG_DISTANCE = HUG_RUN_START * HUG_SCALE;
export const BROTHER_RADIUS = 0.18;
/** After the hug he stands this far in front of her, so she can walk away from him. */
export const BROTHER_GAP = 0.5;

/** Where the clip is put in the room: its origin (Elise) and its turn about the vertical axis. */
export interface HugStage {
  x: number;
  z: number;
  angle: number;
}

/** Put the clip where Elise stands, turned so that he comes from the door. */
export function hugStage(elise: { x: number; z: number }, from: { x: number; z: number } = BROTHER_ENTRY): HugStage {
  const dx = from.x - elise.x;
  const dz = from.z - elise.z;
  // A turn by `angle` about Y takes the clip's +X to (cos angle, -sin angle).
  return { x: elise.x, z: elise.z, angle: Math.hypot(dx, dz) < 1e-6 ? 0 : Math.atan2(-dz, dx) };
}

/** A direction of the clip (x, z) as a direction in the room. */
function inRoom(stage: HugStage, x: number, z: number): { x: number; z: number } {
  const c = Math.cos(stage.angle);
  const s = Math.sin(stage.angle);
  return { x: x * c + z * s, z: -x * s + z * c };
}

/** Where he is `along` clip units from her, on the line he runs. */
export function onRunLine(stage: HugStage, along: number): { x: number; z: number } {
  const d = inRoom(stage, 1, 0);
  return { x: stage.x + d.x * along * HUG_SCALE, z: stage.z + d.z * along * HUG_SCALE };
}

export interface Brother {
  /** away: not in the flat yet. here: he stands in the living room. */
  phase: "away" | "here";
  x: number;
  z: number;
  /** Heading in radians, like the player's: 0 faces +Z. */
  yaw: number;
}

export function createBrother(): Brother {
  return { phase: "away", x: BROTHER_ENTRY.x, z: BROTHER_ENTRY.z, yaw: Math.PI };
}

/**
 * The clip is over: the playable Elise stands where and how the clip's Elise does, and he stands
 * in front of her, facing her, and is in the way like anybody else.
 */
export function settleAfterHug(b: Brother, elise: { x: number; z: number; yaw: number }, stage: HugStage): void {
  const facing = inRoom(stage, HUG_ELISE_FACING.x, HUG_ELISE_FACING.z);
  elise.x = stage.x;
  elise.z = stage.z;
  elise.yaw = Math.atan2(facing.x, facing.z);
  const d = inRoom(stage, 1, 0);
  b.phase = "here";
  b.x = stage.x + d.x * BROTHER_GAP;
  b.z = stage.z + d.z * BROTHER_GAP;
  b.yaw = Math.atan2(-d.x, -d.z);
  standIn("brother", { room: BROTHER_ROOM, x: b.x, z: b.z, radius: BROTHER_RADIUS });
}
