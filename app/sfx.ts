/* ------------------------------------------------------------------ */
/*  Tiny Web-Audio sound kit — no audio files, all synthesized.        */
/*  Every sound is a short envelope so it feels crisp and "game-y".    */
/* ------------------------------------------------------------------ */

let ctx: AudioContext | null = null;
let muted = false;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  // browsers suspend the context until a user gesture — resume on demand
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

/** Call once from a user gesture (e.g. the first tap) to unlock audio. */
export function unlockAudio() {
  ac();
}

export function setMuted(v: boolean) {
  muted = v;
}
export function isMuted() {
  return muted;
}

type ToneOpts = {
  freq: number;
  dur?: number;
  type?: OscillatorType;
  gain?: number;
  attack?: number;
  slideTo?: number; // glide the frequency toward this value
  delay?: number;
};

function tone({ freq, dur = 0.14, type = "sine", gain = 0.16, attack = 0.006, slideTo, delay = 0 }: ToneOpts) {
  const c = ac();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Soft, satisfying "pop" for selecting an option. */
export function playPop() {
  tone({ freq: 320, slideTo: 620, dur: 0.12, type: "triangle", gain: 0.18 });
  tone({ freq: 880, dur: 0.06, type: "sine", gain: 0.06, delay: 0.02 });
}

/** Rising two-note "collect" blip when an ingredient is banked. */
export function playCollect() {
  tone({ freq: 523.25, dur: 0.1, type: "triangle", gain: 0.16 }); // C5
  tone({ freq: 783.99, dur: 0.13, type: "triangle", gain: 0.16, delay: 0.09 }); // G5
}

/** Little tick as a slider crosses a milestone. */
export function playTick() {
  tone({ freq: 1200, dur: 0.03, type: "square", gain: 0.05 });
}

/** Triumphant arpeggio chime for the final "bowl unlocked" moment. */
export function playWin() {
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C E G C — major arpeggio
  notes.forEach((f, i) =>
    tone({ freq: f, dur: 0.4, type: "triangle", gain: 0.15, delay: i * 0.11 })
  );
  // sparkle on top
  tone({ freq: 1568, dur: 0.5, type: "sine", gain: 0.07, delay: 0.44 });
}
