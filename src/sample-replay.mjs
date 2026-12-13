// @ts-check
/**
 * Scripted clock for the keyless preview.
 * These points are written in this file. They are not a camera recording and not SDK output.
 * The tide still has to settle from the trace. The numbers are fixtures, labeled scripted in the UI.
 */

/** Calm scripted breath, a little under twelve a minute. */
export const SAMPLE_PERIOD_MS = 5200;

export const SAMPLE_PULSE = 71;

export const SAMPLE_HRV = 46;

export const SAMPLE_ORIGIN = "scripted";

/** Millisecond marks for the scripted timeline. */
export const REPLAY_MARKS = Object.freeze({
  frameUntil: 4500,
  quietAt: 18000,
  quietUntil: 23000,
  talkAt: 23000,
  talkUntil: 28000,
  moveAt: 28000,
  moveUntil: 32000,
});

/**
 * @param {number} [breaths]
 * @returns {{ t: number, value: number }[]}
 */
export function sampleTrace(breaths = 5) {
  const count = Number.isFinite(breaths) && breaths > 1 ? breaths : 5;
  const step = 200;
  const total = SAMPLE_PERIOD_MS * count;
  /** @type {{ t: number, value: number }[]} */
  const points = [];
  for (let t = 0; t <= total; t += step) {
    const phase = (t % SAMPLE_PERIOD_MS) / SAMPLE_PERIOD_MS;
    points.push({ t, value: Number(Math.sin(Math.PI * phase).toFixed(4)) });
  }
  return points;
}

/**
 * @param {{ t: number, value: number }[]} [trace]
 */
export function sampleFrame(trace = sampleTrace()) {
  const last = trace[trace.length - 1];
  return {
    origin: SAMPLE_ORIGIN,
    timestampUs: (last?.t ?? 0) * 1000,
    frame: {
      origin: SAMPLE_ORIGIN,
      breathing: {
        upperTrace: trace.map((point) => ({
          value: point.value,
          timestampUs: point.t * 1000,
        })),
        rate: {
          value: 60_000 / SAMPLE_PERIOD_MS,
          confidence: 82,
          stable: true,
        },
      },
      cardio: {
        pulseRate: { value: SAMPLE_PULSE, confidence: 80, stable: true },
        hrv: { value: SAMPLE_HRV, confidence: 74, stable: true },
      },
    },
  };
}

function emptyScriptedFrame() {
  return {
    origin: SAMPLE_ORIGIN,
    breathing: { upperTrace: [], rate: [] },
    cardio: { pulseRate: [], hrv: [] },
    talking: false,
  };
}

/**
 * Scripted timeline. Framing and talking pauses hide numbers.
 * A quiet stretch sends nothing new, so a shown fixture can go stale.
 * The fixture values themselves are not changed, and they are not measurements.
 * @param {number} elapsedMs
 */
export function replayMoment(elapsedMs) {
  const elapsed = Number(elapsedMs);
  const t = Number.isFinite(elapsed) && elapsed > 0 ? elapsed : 0;
  const frame = sampleFrame(sampleTrace()).frame;
  if (t < REPLAY_MARKS.frameUntil) {
    return { frame, hold: /** @type {const} */ ("frame"), talking: false, quiet: false, origin: SAMPLE_ORIGIN };
  }
  if (t >= REPLAY_MARKS.quietAt && t < REPLAY_MARKS.quietUntil) {
    return {
      frame: emptyScriptedFrame(),
      hold: /** @type {const} */ (""),
      talking: false,
      quiet: true,
      origin: SAMPLE_ORIGIN,
    };
  }
  if (t >= REPLAY_MARKS.talkAt && t < REPLAY_MARKS.talkUntil) {
    return {
      frame: { ...frame, talking: true },
      hold: /** @type {const} */ ("talk"),
      talking: true,
      quiet: false,
      origin: SAMPLE_ORIGIN,
    };
  }
  if (t >= REPLAY_MARKS.moveAt && t < REPLAY_MARKS.moveUntil) {
    return { frame, hold: /** @type {const} */ ("move"), talking: false, quiet: false, origin: SAMPLE_ORIGIN };
  }
  return { frame, hold: /** @type {const} */ (""), talking: false, quiet: false, origin: SAMPLE_ORIGIN };
}
