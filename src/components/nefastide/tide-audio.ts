export type TidePhaseCue = "inhale" | "hold" | "exhale";

export type TideAudio = {
  resume: () => Promise<void>;
  setSwell: (swell: number) => void;
  chime: (phase: TidePhaseCue) => void;
  statusChime: (kind: "lock" | "warn") => void;
  stop: () => void;
};

const silent: TideAudio = {
  async resume() {},
  setSwell() {},
  chime() {},
  statusChime() {},
  stop() {},
};

export function createTideAudio(): TideAudio {
  if (typeof window === "undefined" || typeof window.AudioContext === "undefined") return silent;
  try {
    const ctx = new window.AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);

    const length = Math.floor(ctx.sampleRate * 2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x6d2b79f5;
    for (let i = 0; i < length; i += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = seed / 0xffffffff * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 320;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 98;
    const oscGain = ctx.createGain();
    oscGain.gain.value = 0;
    osc.connect(oscGain);
    oscGain.connect(master);
    noise.start();
    osc.start();

    let closed = false;

    return {
      async resume() {
        if (ctx.state !== "running") await ctx.resume();
      },
      setSwell(swell: number) {
        if (closed) return;
        const now = ctx.currentTime;
        if (!(swell > 0)) {
          oscGain.gain.setTargetAtTime(0.0001, now, 0.05);
          noiseGain.gain.setTargetAtTime(0.0001, now, 0.05);
          return;
        }
        const amount = Math.min(1, Math.max(0, swell));
        const pitch = 128 + amount * 128;
        osc.frequency.setTargetAtTime(pitch, now, 0.09);
        oscGain.gain.setTargetAtTime(0.01 + amount * 0.055, now, 0.07);
        noiseGain.gain.setTargetAtTime(0.02 + amount * 0.1, now, 0.12);
        filter.frequency.setTargetAtTime(180 + amount * 460, now, 0.1);
      },
      chime(phase: TidePhaseCue) {
        if (closed || ctx.state !== "running") return;
        const now = ctx.currentTime;
        const tone = ctx.createOscillator();
        const gain = ctx.createGain();
        const pitch = phase === "inhale" ? 523.25 : phase === "hold" ? 392 : 349.23;
        tone.type = "sine";
        tone.frequency.setValueAtTime(pitch, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.028, now + 0.045);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        tone.connect(gain);
        gain.connect(master);
        tone.start(now);
        tone.stop(now + 0.58);
      },
      statusChime(kind: "lock" | "warn") {
        if (closed || ctx.state !== "running") return;
        const now = ctx.currentTime;
        const tone = ctx.createOscillator();
        const gain = ctx.createGain();
        tone.type = "sine";
        tone.frequency.setValueAtTime(kind === "lock" ? 659.25 : 311.13, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.04, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
        tone.connect(gain);
        gain.connect(master);
        tone.start(now);
        tone.stop(now + 0.74);
      },
      stop() {
        if (closed) return;
        closed = true;
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.linearRampToValueAtTime(0, now + 0.08);
        window.setTimeout(() => {
          try {
            noise.stop();
            osc.stop();
            void ctx.close();
          } catch {
            /* already closed */
          }
        }, 140);
      },
    };
  } catch {
    return silent;
  }
}
