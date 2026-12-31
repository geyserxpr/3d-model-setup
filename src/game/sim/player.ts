import { circleBlocked, type RoomId } from "./collision";

// Feel constants
export const WALK_SPEED = 1.15; // m/s, matched to the "Walk swaying" stride
export const SPRINT_SPEED = 3.2; // m/s while Shift is held
export const TURN_RATE = 9; // how fast the character turns to her heading
export const PLAYER_RADIUS = 0.2;
// Where the Elise of the opening ends: on her feet at the edge of the bed she got up from, facing the room (+X).
// x is 14 mm past her exact spot (0.206), the closest floor her circle fits on beside the bed.
// The camera starts behind her (it sits on the side camYaw points to).
const SPAWN_YAW = Math.PI / 2;
export const SPAWN = { x: 0.22, z: -0.68, yaw: SPAWN_YAW, camYaw: SPAWN_YAW - Math.PI };

export interface PlayerState {
  /** The room she is in; x and z are in that room's own coordinates. */
  room: RoomId;
  x: number;
  z: number;
  /** Heading in radians; 0 faces +Z, forward = (sin yaw, cos yaw). */
  yaw: number;
  moving: boolean;
  /** True while she moves with sprint held. */
  sprinting: boolean;
}

/** How close to a point counts as having reached it when she walks by herself. */
export const ARRIVE_DISTANCE = 0.08;

/**
 * Walk her along a path by herself, at walking pace and around furniture like any other step.
 * Points she has reached are dropped from the path. Returns true while she is still on her way.
 */
export function walkAlong(p: PlayerState, path: { x: number; z: number }[], dt: number): boolean {
  while (path[0] && Math.hypot(path[0].x - p.x, path[0].z - p.z) <= ARRIVE_DISTANCE) path.shift();
  const next = path[0];
  if (!next) {
    p.moving = false;
    p.sprinting = false;
    return false;
  }
  // stepPlayer walks away from the camera, so put the "camera" straight behind her way.
  stepPlayer(p, { fwd: 1, strafe: 0, sprint: false }, Math.atan2(p.x - next.x, p.z - next.z), dt);
  return true;
}

/** Stand still and turn to face a point, by the shortest way round. */
export function turnToward(p: PlayerState, target: { x: number; z: number }, dt: number): void {
  p.moving = false;
  p.sprinting = false;
  let diff = Math.atan2(target.x - p.x, target.z - p.z) - p.yaw;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  p.yaw += diff * (1 - Math.exp(-TURN_RATE * dt));
}

/** Merged input axes, each -1..1. fwd: W/S, strafe: D/A. sprint: Shift held. */
export interface MoveInput {
  fwd: number;
  strafe: number;
  sprint?: boolean;
}

export function createPlayer(): PlayerState {
  return { room: "bedroom", x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, moving: false, sprinting: false };
}

/**
 * Advance the player. camYaw is the orbit angle of the camera around the
 * player (0 = camera sits on +Z looking toward -Z), so W walks away from it.
 */
export function stepPlayer(p: PlayerState, input: MoveInput, camYaw: number, dt: number): void {
  const fx = -Math.sin(camYaw);
  const fz = -Math.cos(camYaw);
  const rx = Math.cos(camYaw);
  const rz = -Math.sin(camYaw);
  let mx = fx * input.fwd + rx * input.strafe;
  let mz = fz * input.fwd + rz * input.strafe;
  const len = Math.hypot(mx, mz);
  p.moving = len > 0.01;
  p.sprinting = p.moving && input.sprint === true;
  if (!p.moving) return;
  mx /= len;
  mz /= len;

  // Turn toward the heading by the shortest way round.
  const target = Math.atan2(mx, mz);
  let diff = target - p.yaw;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  p.yaw += diff * (1 - Math.exp(-TURN_RATE * dt));

  // One axis at a time, so she slides along walls and furniture.
  const step = (p.sprinting ? SPRINT_SPEED : WALK_SPEED) * Math.min(len, 1) * dt;
  const nx = p.x + mx * step;
  if (!circleBlocked(nx, p.z, PLAYER_RADIUS, p.room)) p.x = nx;
  const nz = p.z + mz * step;
  if (!circleBlocked(p.x, nz, PLAYER_RADIUS, p.room)) p.z = nz;
}
