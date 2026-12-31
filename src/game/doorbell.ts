// The doorbell: two soft chime notes ("ding-dong") made in the browser, so there is no sound file to load.
let ctx: AudioContext | null = null;

function chime(audio: AudioContext, freq: number, at: number, length: number): void {
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.22, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(audio.destination);
  // A bell is its note plus a quieter, higher partial.
  for (const [mult, level] of [[1, 1], [2.76, 0.25]] as const) {
    const osc = audio.createOscillator();
    const part = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * mult;
    part.gain.value = level;
    osc.connect(part).connect(gain);
    osc.start(at);
    osc.stop(at + length);
  }
}

/** Ring once. Does nothing where the browser has no sound. */
export function ringDoorbell(): void {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime + 0.02;
    chime(ctx, 659.25, now, 0.9); // E5
    chime(ctx, 523.25, now + 0.42, 1.1); // C5
  } catch {
    // No sound on this device: the caption on screen still shows the bell.
  }
}
