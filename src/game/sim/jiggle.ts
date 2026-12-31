// Soft-body follow-through: a damped spring that trails a moving anchor.
// Pure maths, no three.js: the scene feeds anchor positions and reads offsets.

// Feel constants
export const JIGGLE_FREQUENCY = 3.4; // bounces per second
export const JIGGLE_DAMPING = 0.47; // 0 = rings forever, 1 = no bounce
export const JIGGLE_MAX_OFFSET = 0.03; // metres the soft part may trail its anchor

export interface SpringFeel {
  /** Bounces per second. */
  frequency: number;
  /** 0 = rings forever, 1 = no bounce. */
  damping: number;
  /** Metres the soft part may trail its anchor. */
  maxOffset: number;
}
/** The gentle follow-through of a model without soft bones of its own. */
export const SOFT_FEEL: SpringFeel = { frequency: JIGGLE_FREQUENCY, damping: JIGGLE_DAMPING, maxOffset: JIGGLE_MAX_OFFSET };
/** A model with its own breast bones: a slower, deeper bounce that swings on for a few beats after she stops. */
export const BOUNCY_FEEL: SpringFeel = { frequency: 2.7, damping: 0.37, maxOffset: 0.034 };
const MAX_SUBSTEP = 1.1 / 120;

export interface Spring {
  ready: boolean;
  // position and velocity of the soft point, world space
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  // last anchor, to measure how fast the body itself moves
  ax: number; ay: number; az: number;
  // result: where the soft point sits relative to its anchor
  ox: number; oy: number; oz: number;
}

export function createSpring(): Spring {
  return { ready: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ax: 0, ay: 0, az: 0, ox: 0, oy: 0, oz: 0 };
}

/** Advance the spring toward the anchor (tx, ty, tz) and update its offset. */
export function stepSpring(s: Spring, tx: number, ty: number, tz: number, dt: number, feel: SpringFeel = SOFT_FEEL): void {
  if (!s.ready || dt <= 0) {
    if (!s.ready) {
      s.x = tx; s.y = ty; s.z = tz;
      s.vx = s.vy = s.vz = 0;
      s.ready = true;
    }
    s.ax = tx; s.ay = ty; s.az = tz;
    s.ox = s.x - tx; s.oy = s.y - ty; s.oz = s.z - tz;
    return;
  }
  const w = 2 * Math.PI * feel.frequency;
  const k = w * w;
  const c = 2 * feel.damping * w;
  // Damping acts on speed relative to the body, so steady walking leaves no lag:
  // only speeding up, stopping, turning and the bob of each step excite it.
  const avx = (tx - s.ax) / dt;
  const avy = (ty - s.ay) / dt;
  const avz = (tz - s.az) / dt;
  const steps = Math.max(1, Math.ceil(dt / MAX_SUBSTEP));
  const h = dt / steps;
  for (let i = 1; i <= steps; i++) {
    const f = (i - 1) / steps; // anchor at the start of this substep
    const cx = s.ax + (tx - s.ax) * f;
    const cy = s.ay + (ty - s.ay) * f;
    const cz = s.az + (tz - s.az) * f;
    s.vx += (-k * (s.x - cx) - c * (s.vx - avx)) * h;
    s.vy += (-k * (s.y - cy) - c * (s.vy - avy)) * h;
    s.vz += (-k * (s.z - cz) - c * (s.vz - avz)) * h;
    s.x += s.vx * h;
    s.y += s.vy * h;
    s.z += s.vz * h;
  }
  let ox = s.x - tx;
  let oy = s.y - ty;
  let oz = s.z - tz;
  const len = Math.hypot(ox, oy, oz);
  if (len > feel.maxOffset) {
    // Hit the limit of the soft tissue: stay on it and move with the body.
    const m = feel.maxOffset / len;
    ox *= m; oy *= m; oz *= m;
    s.x = tx + ox; s.y = ty + oy; s.z = tz + oz;
    s.vx = avx; s.vy = avy; s.vz = avz;
  }
  s.ax = tx; s.ay = ty; s.az = tz;
  s.ox = ox; s.oy = oy; s.oz = oz;
}
