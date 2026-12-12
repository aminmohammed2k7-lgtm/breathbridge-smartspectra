import assert from "node:assert/strict";
import test from "node:test";
import {
  GENTLE_START_PERIOD_MS,
  TARGET_PERIOD_MS,
  breathPhase,
  breathsPerMin,
  nextGuidedPeriodMs,
  peakToPeakIntervals,
  restingPeriodMs,
  samplesFromTrace,
  settledBreathPeriod,
} from "./pacer.mjs";

test("peak-to-peak interval ignores a constant pipeline delay", () => {
  const base = [
    { t: 0, value: 0 },
    { t: 1000, value: 5 },
    { t: 2000, value: 0 },
    { t: 3500, value: 0 },
    { t: 5000, value: 5 },
    { t: 6500, value: 0 },
  ];
  const delayed = base.map((sample) => ({ t: sample.t + 250, value: sample.value }));
  const raw = peakToPeakIntervals(base);
  const late = peakToPeakIntervals(delayed);
  assert.deepEqual(raw, [4000]);
  assert.deepEqual(late, raw);
});

test("resting period is the median usable interval and is null when empty", () => {
  assert.equal(restingPeriodMs([]), null);
  assert.equal(restingPeriodMs([400]), null);
  assert.equal(restingPeriodMs([4000, 4200]), 4100);
  assert.equal(restingPeriodMs([3000, 9000, 4000]), 4000);
});

test("the live tide waits for several close intervals before it locks", () => {
  assert.equal(settledBreathPeriod([]), null);
  assert.equal(settledBreathPeriod([4000]), null);
  assert.equal(settledBreathPeriod([4000, 4100]), null);
  assert.equal(settledBreathPeriod([4000, 4100, 4200]), 4100);
  assert.equal(settledBreathPeriod([3000, 5000, 8000]), null);
  assert.equal(settledBreathPeriod([2000, 7000, 4000, 4100, 4050]), 4050);
});

test("guided period eases toward six breaths a minute without jumping", () => {
  const next = nextGuidedPeriodMs(GENTLE_START_PERIOD_MS);
  assert.equal(next, 5600);
  assert.ok(next > GENTLE_START_PERIOD_MS);
  assert.ok(next < TARGET_PERIOD_MS);
  assert.equal(nextGuidedPeriodMs(TARGET_PERIOD_MS), TARGET_PERIOD_MS);
});

test("guided period stays inside a calm range", () => {
  assert.equal(nextGuidedPeriodMs(500, { minMs: 2500 }), 2500);
  assert.equal(nextGuidedPeriodMs(30_000, { maxMs: 14_000 }), 14_000);
  assert.equal(nextGuidedPeriodMs(Number.NaN), TARGET_PERIOD_MS);
});

test("breath phase uses a longer out-breath", () => {
  assert.deepEqual(breathPhase(0, 10_000).phase, "inhale");
  assert.equal(breathPhase(2_000, 10_000).phase, "inhale");
  assert.ok(Math.abs(breathPhase(2_000, 10_000).progress - 0.5) < 1e-9);
  assert.equal(breathPhase(4_000, 10_000).phase, "exhale");
  assert.equal(breathPhase(4_000, 10_000).progress, 0);
  assert.equal(breathPhase(7_000, 10_000).phase, "exhale");
});

test("trace samples keep microsecond spacing and do not invent points", () => {
  const samples = samplesFromTrace(
    [
      { value: 0.2, timestampUs: 1_000_000 },
      { value: 0.8, timestampUs: 5_000_000 },
    ],
    9_000_000,
  );
  assert.deepEqual(samples, [
    { t: 1000, value: 0.2 },
    { t: 5000, value: 0.8 },
  ]);
  assert.deepEqual(samplesFromTrace(null, 0), []);
  assert.deepEqual(samplesFromTrace({ value: 1.5 }, 2_000_000), [{ t: 2000, value: 1.5 }]);
});

test("breaths per minute is null for an unusable period", () => {
  assert.equal(breathsPerMin(10_000), 6);
  assert.equal(breathsPerMin(0), null);
  assert.equal(breathsPerMin(Number.NaN), null);
});
