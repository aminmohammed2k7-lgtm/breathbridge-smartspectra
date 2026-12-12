export type TideAudio = {
  resume: () => Promise<void>;
  setSwell: (swell: number) => void;
  chime: (high: boolean) => void;
  stop: () => void;
};

const silent: TideAudio = {
  async resume() {},
  setSwell() {},
  chime() {},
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

    let last = 0;
    let closed = false;

    return {
      async resume() {
        if (ctx.state !== "running") await ctx.resume();
      },
      setSwell(swell: number) {
        if (closed) return;
        const amount = Math.min(1, Math.max(0, swell));
        const nowMs = performance.now();
        if (amount !== 0 && nowMs - last < 80) return;
        last = nowMs;
        const now = ctx.currentTime;
        noiseGain.gain.cancelScheduledValues(now);
        noiseGain.gain.linearRampToValueAtTime(amount * 0.35, now + 0.12);
        filter.frequency.cancelScheduledValues(now);
        filter.frequency.linearRampToValueAtTime(240 + amount * 380, now + 0.12);
        oscGain.gain.cancelScheduledValues(now);
        oscGain.gain.linearRampToValueAtTime(amount * 0.045, now + 0.12);
        osc.frequency.cancelScheduledValues(now);
        osc.frequency.linearRampToValueAtTime(92 + amount * 28, now + 0.18);
      },
      chime(high: boolean) {
        if (closed || ctx.state !== "running") return;
        const now = ctx.currentTime;
        const tone = ctx.createOscillator();
        const gain = ctx.createGain();
        tone.type = "sine";
        tone.frequency.value = high ? 392 : 311;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        tone.connect(gain);
        gain.connect(master);
        tone.start(now);
        tone.stop(now + 0.46);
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
