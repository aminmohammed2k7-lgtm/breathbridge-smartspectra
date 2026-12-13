import assert from "node:assert/strict";
import test from "node:test";
import { peakToPeakIntervals, samplesFromTrace, settledBreathPeriod } from "./pacer.mjs";
import {
  replayMoment,
  sampleFrame,
  sampleTrace,
  SAMPLE_HRV,
  SAMPLE_PERIOD_MS,
  SAMPLE_PULSE,
} from "./sample-replay.mjs";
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

test("replay pauses for framing, talking, and movement without signal 16", () => {
  const early = replayMoment(1000);
  const quiet = replayMoment(10_000);
  const talking = replayMoment(15_000);
  const moving = replayMoment(23_000);
  assert.equal(early.hold, "frame");
  assert.equal(quiet.hold, "");
  assert.equal(quiet.talking, false);
  assert.equal(talking.hold, "talk");
  assert.equal(talking.talking, true);
  assert.equal(moving.hold, "move");
  for (const moment of [early, quiet, talking, moving]) {
    assert.equal(JSON.stringify(moment).includes("ARTERIAL"), false);
    assert.equal(gatedDisplay(moment.frame).pulse, SAMPLE_PULSE);
  }
});
