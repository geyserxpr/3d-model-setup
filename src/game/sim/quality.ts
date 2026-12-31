// Picture quality that follows the device: when frames stay slow, the picture gets a little
// less sharp first, and loses its soft contact shading last. A step that does not help is undone.

/** Share of the full sharpness at each level; the last level also drops the soft shading. */
export const QUALITY_SCALES = [1, 0.85, 0.72, 0.72] as const;
export const LOWEST_QUALITY = QUALITY_SCALES.length - 1;
/** The soft contact shading stays on at every level but the last. */
export const shadingOn = (level: number) => level < LOWEST_QUALITY;

const WINDOW_MS = 2000; // frames are averaged over this long
const SLOW_MS = 22; // slower than about 45 frames a second
const SLOW_WINDOWS = 2; // this many slow windows in a row before a step
const HOLD_WINDOWS = 1; // windows skipped after a step: the change itself costs a frame or two
const MUST_GAIN = 0.9; // a step must bring the frame time under this share of what it was
const PAUSED_S = 0.25; // a longer frame means the tab was hidden

export interface Quality {
  level: number;
  ms: number;
  frames: number;
  slow: number;
  hold: number;
  /** Frame time before the last step, while its result is still being judged. */
  before: number | null;
  /** True once a step did not help: the level stays where it is. */
  settled: boolean;
}

export function createQuality(): Quality {
  return { level: 0, ms: 0, frames: 0, slow: 0, hold: 0, before: null, settled: false };
}

/** Feed one frame. Returns true when the level changed. */
export function stepQuality(q: Quality, delta: number): boolean {
  if (q.settled || delta > PAUSED_S) return false;
  q.ms += delta * 1000;
  q.frames += 1;
  if (q.ms < WINDOW_MS) return false;
  const mean = q.ms / q.frames;
  q.ms = 0;
  q.frames = 0;
  if (q.hold > 0) {
    q.hold -= 1;
    return false;
  }
  if (q.before !== null) {
    const helped = mean < q.before * MUST_GAIN;
    q.before = null;
    if (!helped) {
      // Something else holds the frame rate (a 30 Hz screen, a busy machine): give the look back.
      q.level -= 1;
      q.settled = true;
      return true;
    }
  }
  q.slow = mean > SLOW_MS ? q.slow + 1 : 0;
  if (q.slow < SLOW_WINDOWS || q.level >= LOWEST_QUALITY) return false;
  q.level += 1;
  q.slow = 0;
  q.hold = HOLD_WINDOWS;
  q.before = mean;
  return true;
}
