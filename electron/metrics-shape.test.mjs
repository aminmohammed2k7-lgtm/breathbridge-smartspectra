import assert from "node:assert/strict";
import test from "node:test";
import { plainMetrics } from "./smartspectra-session.mjs";

test("a talking flag is kept and the pressure trace is not", () => {
  const frame = plainMetrics({
    breathing: { rate: [{ value: 12, confidence: 80, stable: true }] },
    cardio: {
      pulseRate: [{ value: 70, confidence: 80, stable: true }],
      hrv: [{ value: 46, confidence: 70, stable: true }],
    },
    face: { talking: [{ detected: false }, { detected: true }] },
    ignored: { name: "ARTERIAL_PRESSURE_TRACE" },
  });
  assert.equal(frame?.talking, true);
  assert.equal(JSON.stringify(frame).includes("ARTERIAL"), false);
  assert.equal(JSON.stringify(frame).includes("ignored"), false);
  const quiet = plainMetrics({ face: { talking: [{ detected: false }] } });
  assert.equal(quiet?.talking, false);
});
