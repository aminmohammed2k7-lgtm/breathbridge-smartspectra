import assert from "node:assert/strict";
import test from "node:test";
import { peakToPeakIntervals, samplesFromTrace, settledBreathPeriod } from "./pacer.mjs";
import { sampleFrame, sampleTrace, SAMPLE_HRV, SAMPLE_PERIOD_MS, SAMPLE_PULSE } from "./sample-replay.mjs";
import { gatedDisplay, metricsForSession } from "./stability-gate.mjs";

test("the recorded sample settles the tide and never asks for signal 16", () => {
  const recorded = sampleFrame(sampleTrace());
  const blob = JSON.stringify(recorded);
  assert.equal(blob.includes("ARTERIAL_PRESSURE_TRACE"), false);
  assert.equal(metricsForSession({ breathingMetrics: ["BREATHING_RATE"], cardioMetrics: [15, 16, 17] }, false).includes(16), false);
  const display = gatedDisplay(recorded.frame);
  assert.equal(display.feedsPacer, true);
  assert.equal(display.pulse, SAMPLE_PULSE);
  assert.equal(display.hrv, SAMPLE_HRV);
  assert.ok(Math.abs((display.breathingRate ?? 0) - 60_000 / SAMPLE_PERIOD_MS) < 0.001);
  const samples = samplesFromTrace(recorded.frame.breathing.upperTrace, recorded.timestampUs);
  assert.equal(settledBreathPeriod(peakToPeakIntervals(samples)), SAMPLE_PERIOD_MS);
});
