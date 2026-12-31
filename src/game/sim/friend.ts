import { standIn, type RoomId } from "./collision";

/** Aly, Elise's friend: she is on the living room sofa when Elise comes back from the store. */
export const FRIEND_ROOM: RoomId = "living";
/**
 * Where she sits: the middle of the sofa, facing the coffee table (-X). x puts her knees just
 * past the front edge of the cushion; further back (larger x) her shins go through it.
 */
export const SEAT = { x: 0.84, z: 1.87, yaw: -Math.PI / 2 };
/** She stays seated this long after Elise walks in. */
export const SIT_SECONDS = 3;
/** Length of her "standing from seated" clip. */
export const STAND_SECONDS = 2.625;
/** How far the standing clip carries her forward, off the sofa. */
export const STAND_ADVANCE = 0.272;
export const FRIEND_WALK_SPEED = 1.0; // m/s, matched to her walking clip
export const FRIEND_TURN_RATE = 7;
/** She stops this far from Elise. */
export const STOP_DISTANCE = 0.8;
export const FRIEND_RADIUS = 0.2;
/** The end of the gap between the sofa and the coffee table: she walks here first, then to Elise. */
export const AISLE_END = { x: 0.45, z: 3.05 };

/** The front door she leaves by: the middle of the doorway, and how far to either side she may stand. */
export const EXIT = { x: -0.89, z: 4.15, side: 0.47 };
/** She keeps at least this far from Elise on her way out. */
export const EXIT_CLEARANCE = 0.45;
/** How long she stands at the door before she is gone: the screen dips dark over this time. */
export const EXIT_SECONDS = 0.15;

export interface Friend {
  /**
   * away: not in the flat yet. seated, standing, walking: her arrival scene. arrived: she stands by Elise.
   * leaving: she walks to the front door. exiting: she is at the door. gone: she has left for good.
   */
  phase: "away" | "seated" | "standing" | "walking" | "arrived" | "leaving" | "exiting" | "gone";
  /** Seconds into the current phase. */
  t: number;
  x: number;
  z: number;
  /** Heading in radians, like the player's: 0 faces +Z. */
  yaw: number;
  /** The points still to walk to; the last one is where she stops. */
  path: { x: number; z: number }[];
  /** Who she walks up to. */
  target: { x: number; z: number };
}

export function createFriend(): Friend {
  return { phase: "away", t: 0, x: SEAT.x, z: SEAT.z, yaw: SEAT.yaw, path: [], target: { x: 0, z: 0 } };
}

/** How far forward she has moved `t` seconds into standing up. */
export function standAdvance(t: number): number {
  const k = Math.min(Math.max(t / STAND_SECONDS, 0), 1);
  return STAND_ADVANCE * k * k * (3 - 2 * k);
}

/** True while her arrival scene plays: Elise waits and the camera shows the sofa. */
export function friendBusy(f: Friend): boolean {
  return f.phase === "seated" || f.phase === "standing" || f.phase === "walking";
}

/** Elise came home: Aly is on the sofa, and will walk up to where Elise stands. Happens once. */
export function visit(f: Friend, target: { x: number; z: number }): boolean {
  if (f.phase !== "away") return false;
  const dx = AISLE_END.x - target.x;
  const dz = AISLE_END.z - target.z;
  const len = Math.hypot(dx, dz) || 1;
  f.phase = "seated";
  f.t = 0;
  f.x = SEAT.x;
  f.z = SEAT.z;
  f.yaw = SEAT.yaw;
  f.target = { x: target.x, z: target.z };
  f.path = [
    { ...AISLE_END },
    { x: target.x + (dx / len) * STOP_DISTANCE, z: target.z + (dz / len) * STOP_DISTANCE },
  ];
  return true;
}

/** True while she walks out: Elise waits, with her usual camera. */
export function friendLeaving(f: Friend): boolean {
  return f.phase === "leaving" || f.phase === "exiting";
}

/**
 * The talk is over: she walks to the front door. With Elise standing in the doorway she goes
 * to the side of it nearer to herself. Returns true when she sets off.
 */
export function leave(f: Friend, elise: { x: number; z: number }): boolean {
  if (f.phase !== "arrived") return false;
  const near = f.x >= EXIT.x ? 1 : -1;
  const spots = [0, near, -near].map((k) => ({ x: EXIT.x + k * EXIT.side, z: EXIT.z }));
  const free = spots.find((s) => Math.hypot(s.x - elise.x, s.z - elise.z) >= EXIT_CLEARANCE);
  f.path = [free ?? { x: EXIT.x, z: EXIT.z }];
  f.phase = "leaving";
  f.t = 0;
  standIn("friend", null);
  return true;
}

/** Walk along her path. Returns true on the step she reaches its last point. */
function walk(f: Friend, dt: number): boolean {
  let left = FRIEND_WALK_SPEED * dt;
  for (let next = f.path[0]; next && left > 0; next = f.path[0]) {
    const dx = next.x - f.x;
    const dz = next.z - f.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 1e-6) {
      let diff = Math.atan2(dx, dz) - f.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      f.yaw += diff * (1 - Math.exp(-FRIEND_TURN_RATE * dt));
    }
    if (dist > left) {
      f.x += (dx / dist) * left;
      f.z += (dz / dist) * left;
      return false;
    }
    f.x = next.x;
    f.z = next.z;
    left -= dist;
    if (f.path.length === 1) break;
    f.path.shift();
  }
  return true;
}

function arrive(f: Friend): void {
  const stop = f.path[f.path.length - 1];
  if (stop) {
    f.x = stop.x;
    f.z = stop.z;
  }
  f.path = [];
  f.yaw = Math.atan2(f.target.x - f.x, f.target.z - f.z);
  f.phase = "arrived";
  f.t = 0;
  // From now on she is in the way like anybody else.
  standIn("friend", { room: FRIEND_ROOM, x: f.x, z: f.z, radius: FRIEND_RADIUS });
}

/**
 * Advance her scene: seated for 3 s, then she stands up, then she walks to Elise. Later, on
 * her way out, she walks to the door, stands there a moment and is gone.
 * Returns true once, on the step she arrives at Elise.
 */
export function stepFriend(f: Friend, dt: number): boolean {
  if (f.phase === "leaving") {
    f.t += dt;
    if (walk(f, dt)) {
      f.path = [];
      f.phase = "exiting";
      f.t = 0;
    }
    return false;
  }
  if (f.phase === "exiting") {
    f.t += dt;
    if (f.t >= EXIT_SECONDS) {
      f.phase = "gone";
      f.t = 0;
    }
    return false;
  }
  if (!friendBusy(f)) return false;
  f.t += dt;
  if (f.phase === "seated") {
    if (f.t >= SIT_SECONDS) {
      f.phase = "standing";
      f.t = 0;
    }
    return false;
  }
  if (f.phase === "standing") {
    const along = standAdvance(f.t);
    f.x = SEAT.x + Math.sin(SEAT.yaw) * along;
    f.z = SEAT.z + Math.cos(SEAT.yaw) * along;
    if (f.t >= STAND_SECONDS) {
      f.phase = "walking";
      f.t = 0;
    }
    return false;
  }
  if (!walk(f, dt)) return false;
  arrive(f);
  return true;
}

/** Skip her scene: she is standing by Elise at once. */
export function skipFriend(f: Friend): boolean {
  if (!friendBusy(f)) return false;
  arrive(f);
  return true;
}
