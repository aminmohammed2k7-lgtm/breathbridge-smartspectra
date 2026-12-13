import assert from "node:assert/strict";
import test from "node:test";
import { hintSaysTalking, metricStale, packetTalking, vitalWindow, STALE_MS, WARMUP_MS } from "./vital-gate.mjs";

test("each vital waits out its own warm-up and stays hidden while talking or unstable", () => {
  assert.equal(WARMUP_MS.pulse, 12_000);
  assert.equal(WARMUP_MS.breathingRate, 30_000);
  assert.equal(WARMUP_MS.hrv, 60_000);
  assert.deepEqual(vitalWindow("pulse", 11_000, 72, false), { show: false, remainingSec: 1 });
  assert.deepEqual(vitalWindow("pulse", 12_000, 72, false), { show: true, remainingSec: 0 });
  assert.deepEqual(vitalWindow("breathingRate", 29_000, 11, false), { show: false, remainingSec: 1 });
  assert.deepEqual(vitalWindow("breathingRate", 30_000, 11, false), { show: true, remainingSec: 0 });
  assert.deepEqual(vitalWindow("hrv", 59_000, 46, false), { show: false, remainingSec: 1 });
  assert.deepEqual(vitalWindow("hrv", 60_000, 46, false), { show: true, remainingSec: 0 });
  assert.equal(vitalWindow("hrv", 90_000, 46, true).show, false);
  assert.equal(vitalWindow("pulse", 20_000, null, false).show, false);
  assert.equal(vitalWindow("pulse", 20_000, null, false).remainingSec, 0);
  assert.equal(vitalWindow("pulse", 20_000, 0, false).show, false);
});

test("a quiet metric turns stale only after it has been seen", () => {
  assert.equal(STALE_MS, 4_000);
  assert.equal(metricStale(0, 10_000), false);
  assert.equal(metricStale(null, 10_000), false);
  assert.equal(metricStale(1_000, 5_000), false);
  assert.equal(metricStale(1_000, 5_001), true);
});

test("talking is read from the packet or the hint", () => {
  assert.equal(hintSaysTalking(0, "user is talking"), true);
  assert.equal(hintSaysTalking(13, "face too close"), false);
  assert.equal(packetTalking({ talking: true }), true);
  assert.equal(packetTalking({ talking: false }), false);
});
