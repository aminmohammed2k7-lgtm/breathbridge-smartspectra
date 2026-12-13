// @ts-check
/**
 * Measured arrival rate for live metric events.
 * Timestamps are monotonic nanoseconds, the same unit as process.hrtime.bigint().
 */

/** Rolling window, 3 seconds. */
export const SIGNAL_WINDOW_NS = 3_000_000_000n;

/** Below this, the live picture is too slow. A missing rate is not treated as slow. */
export const SIGNAL_STABILITY_HZ = 15;

/**
 * Events per second inside the rolling window.
 * Returns null until two events have arrived, so one blip is not a rate.
 * @param {readonly bigint[]} stamps
 * @param {bigint} now
 * @param {bigint} [windowNs]
 * @returns {number | null}
 */
export function signalRateHz(stamps, now, windowNs = SIGNAL_WINDOW_NS) {
  if (typeof now !== "bigint" || typeof windowNs !== "bigint" || windowNs <= 0n) return null;
  if (!Array.isArray(stamps)) return null;
  const start = now - windowNs;
  let count = 0;
  for (const stamp of stamps) {
    if (typeof stamp !== "bigint") continue;
    if (stamp > start && stamp <= now) count += 1;
  }
  if (count < 2) return null;
  return count / (Number(windowNs) / 1e9);
}

/**
 * @param {number | null} hz
 * @returns {boolean}
 */
export function signalRateLow(hz) {
  return typeof hz === "number" && Number.isFinite(hz) && hz < SIGNAL_STABILITY_HZ;
}

/**
 * Same as signalRateHz, except a window that has already elapsed with too few events is 0.
 * Null means the session has not had a full window yet. 0 is measured, not guessed.
 * @param {readonly bigint[]} stamps
 * @param {bigint} now
 * @param {bigint | null | undefined} started
 * @param {bigint} [windowNs]
 * @returns {number | null}
 */
export function signalRateOrIdle(stamps, now, started, windowNs = SIGNAL_WINDOW_NS) {
  const hz = signalRateHz(stamps, now, windowNs);
  if (hz != null) return hz;
  if (typeof now !== "bigint" || typeof started !== "bigint" || typeof windowNs !== "bigint") return null;
  if (now - started >= windowNs) return 0;
  return null;
}
