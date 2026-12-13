// @ts-check
/**
 * Recorded sample for the keyless replay.
 * The tide still has to settle from these points. Nothing here is a live camera reading.
 */

/** Calm recorded breath, a little under twelve a minute. */
export const SAMPLE_PERIOD_MS = 5200;

export const SAMPLE_PULSE = 71;

export const SAMPLE_HRV = 46;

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
    timestampUs: (last?.t ?? 0) * 1000,
    frame: {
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

/**
 * Judge replay timeline. Framing and talking pauses hide numbers.
 * The recorded values themselves are not changed.
 * @param {number} elapsedMs
 */
export function replayMoment(elapsedMs) {
  const elapsed = Number(elapsedMs);
  const t = Number.isFinite(elapsed) && elapsed > 0 ? elapsed : 0;
  const frame = sampleFrame(sampleTrace()).frame;
  if (t < 4500) return { frame, hold: /** @type {const} */ ("frame"), talking: false };
  if (t >= 14000 && t < 18000) {
    return { frame: { ...frame, talking: true }, hold: /** @type {const} */ ("talk"), talking: true };
  }
  if (t >= 22000 && t < 26000) return { frame, hold: /** @type {const} */ ("move"), talking: false };
  return { frame, hold: /** @type {const} */ (""), talking: false };
}
