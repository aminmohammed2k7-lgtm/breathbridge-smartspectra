import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { decodeMetrics } from "@smartspectra/node-sdk";
import { gatedDisplay } from "../src/stability-gate.mjs";
import { samplesFromTrace } from "../src/pacer.mjs";
import { plainMetrics } from "./smartspectra-session.mjs";

const require = createRequire(import.meta.url);
const { Metrics } = require("@smartspectra/node-sdk/messages");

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

test("a protobuf fixture from the installed SDK passes the same gates", () => {
  const encoded = Metrics.encode(
    Metrics.create({
      breathing: {
        rate: [{ value: 14, confidence: 60, stable: true, timestamp: 5_000_000 }],
        upperTrace: [{ value: 0.2, timestamp: 1_000_000 }, { value: 0.9, timestamp: 3_000_000 }],
      },
      cardio: {
        pulseRate: [{ value: 72, confidence: 20, stable: true, timestamp: 5_000_000 }],
        hrv: [{ rmssd: 42, confidence: 70, stable: true, timestamp: 5_000_000 }],
        arterialPressureTrace: [{ value: 3, confidence: 90, stable: true, timestamp: 1 }],
      },
      face: { talking: [{ detected: false, timestamp: 1 }, { detected: true, timestamp: 5_000_000 }] },
    }),
  ).finish();
  const decoded = decodeMetrics(Buffer.from(encoded));
  const frame = plainMetrics(decoded);
  assert.equal(frame?.talking, true);
  assert.equal(JSON.stringify(frame).includes("arterial"), false);
  assert.equal(frame?.cardio.hrv[0].rmssd, 42);
  assert.equal(frame?.breathing.rate[0].timestampUs, 5_000_000);
  const shown = gatedDisplay(frame);
  assert.equal(shown.breathingRate, 14);
  assert.equal(shown.pulse, null);
  assert.equal(shown.hrv, 42);
  assert.equal(shown.feedsPacer, true);
  const samples = samplesFromTrace(frame?.breathing.upperTrace, 0);
  assert.equal(samples.length, 2);
  assert.equal(samples[0].t, 1000);
});
