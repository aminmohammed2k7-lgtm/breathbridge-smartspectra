// @ts-check
/**
 * Per-signal warm-up. A number stays hidden until its own clock finishes,
 * and it stays hidden while the person is talking or the signal is missing.
 * A value that stops arriving turns stale instead of looking live.
 */

export const WARMUP_MS = Object.freeze({
  pulse: 12_000,
  breathingRate: 30_000,
  hrv: 60_000,
});

/** A few seconds without a fresh sample. */
export const STALE_MS = 4_000;

/**
 * @param {'pulse' | 'breathingRate' | 'hrv'} kind
 * @param {number} elapsedMs
 * @param {unknown} value
 * @param {boolean} talking
 * @returns {{ show: boolean, remainingSec: number }}
 */
export function vitalWindow(kind, elapsedMs, value, talking) {
  const need = WARMUP_MS[kind];
  if (need == null) return { show: false, remainingSec: 0 };
  const elapsed = Number(elapsedMs);
  const safeElapsed = Number.isFinite(elapsed) && elapsed > 0 ? elapsed : 0;
  const remainingMs = Math.max(0, need - safeElapsed);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const numeric = Number(value);
  const hasValue = value != null && Number.isFinite(numeric) && numeric > 0;
  if (talking === true || !hasValue || remainingMs > 0) {
    return { show: false, remainingSec };
  }
  return { show: true, remainingSec: 0 };
}

/**
 * A value that was real, then went quiet. Never-seen stays false so warm-up
 * can keep counting instead of looking stale.
 * @param {unknown} seenAtMs
 * @param {unknown} nowMs
 * @param {number} [limitMs]
 * @returns {boolean}
 */
export function metricStale(seenAtMs, nowMs, limitMs = STALE_MS) {
  const seen = Number(seenAtMs);
  const now = Number(nowMs);
  const limit = Number(limitMs);
  if (!Number.isFinite(seen) || seen <= 0) return false;
  if (!Number.isFinite(now) || !Number.isFinite(limit) || limit <= 0) return false;
  return now - seen > limit;
}

/**
 * @param {unknown} code
 * @param {unknown} hint
 */
export function hintSaysTalking(code, hint) {
  const blob = `${code ?? ""} ${hint ?? ""}`.toLowerCase();
  return /\btalk(?:ing)?\b|\bspeech\b|\bspeaking\b/.test(blob);
}

/**
 * @param {unknown} frame
 */
export function packetTalking(frame) {
  if (!frame || typeof frame !== "object") return false;
  return /** @type {{ talking?: unknown }} */ (frame).talking === true;
}
