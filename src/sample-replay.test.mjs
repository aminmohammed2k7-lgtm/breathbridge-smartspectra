import assert from "node:assert/strict";
import test from "node:test";
import { peakToPeakIntervals, samplesFromTrace, settledBreathPeriod } from "./pacer.mjs";
import {
  replayMoment,
  sampleFrame,
  sampleTrace,
  SAMPLE_HRV,
  SAMPLE_ORIGIN,
  SAMPLE_PERIOD_MS,
  SAMPLE_PULSE,
} from "./sample-replay.mjs";
import { gatedDisplay, metricsForSession } from "./stability-gate.mjs";

test("the scripted clock settles the tide and is not an SDK reading", () => {
  const scripted = sampleFrame(sampleTrace());
  const blob = JSON.stringify(scripted);
  assert.equal(scripted.origin, SAMPLE_ORIGIN);
  assert.equal(blob.includes("ARTERIAL_PRESSURE_TRACE"), false);
  assert.equal(blob.includes("recorded"), false);
  assert.equal(metricsForSession({ breathingMetrics: ["BREATHING_RATE"], cardioMetrics: [15, 16, 17] }, false).includes(16), false);
  const display = gatedDisplay(scripted.frame);
  assert.equal(display.feedsPacer, true);
  assert.equal(display.pulse, SAMPLE_PULSE);
  assert.equal(display.hrv, SAMPLE_HRV);
  assert.ok(Math.abs((display.breathingRate ?? 0) - 60_000 / SAMPLE_PERIOD_MS) < 0.001);
  const samples = samplesFromTrace(scripted.frame.breathing.upperTrace, scripted.timestampUs);
  assert.equal(settledBreathPeriod(peakToPeakIntervals(samples)), SAMPLE_PERIOD_MS);
});

test("replay pauses for framing, talking, and movement, then goes quiet", () => {
  const early = replayMoment(1000);
  const showing = replayMoment(10_000);
  const quiet = replayMoment(20_000);
  const talking = replayMoment(25_000);
  const moving = replayMoment(30_000);
  assert.equal(early.hold, "frame");
  assert.equal(early.origin, SAMPLE_ORIGIN);
  assert.equal(showing.hold, "");
  assert.equal(showing.quiet, false);
  assert.equal(showing.talking, false);
  assert.equal(quiet.quiet, true);
  assert.equal(quiet.hold, "");
  assert.equal(gatedDisplay(quiet.frame).pulse, null);
  assert.equal(gatedDisplay(quiet.frame).feedsPacer, false);
  assert.equal(talking.hold, "talk");
  assert.equal(talking.talking, true);
  assert.equal(moving.hold, "move");
  for (const moment of [early, showing, talking, moving]) {
    assert.equal(JSON.stringify(moment).includes("ARTERIAL"), false);
    assert.equal(moment.origin, SAMPLE_ORIGIN);
  }
  assert.equal(gatedDisplay(showing.frame).pulse, SAMPLE_PULSE);
});
