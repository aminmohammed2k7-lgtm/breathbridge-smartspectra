import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { TALKING_METRIC, classifySdkError } from "../src/stability-gate.mjs";
import { cueFromValidation } from "../src/i18n.mjs";
import { bindSessionInput, describeSdk } from "./smartspectra-session.mjs";

test("the installed SDK exposes the methods this app calls, and no vital is invented", async () => {
  const sdk = await import("@smartspectra/node-sdk");
  const pkg = JSON.parse(
    readFileSync(new URL("../node_modules/@smartspectra/node-sdk/package.json", import.meta.url), "utf8"),
  );
  assert.equal(sdk.SmartSpectraSDK.version, pkg.version);
  assert.equal(pkg.version, "3.5.0");
  assert.equal(typeof sdk.decodeMetrics, "function");
  assert.equal(typeof sdk.SmartSpectraSDK.prototype.useFile, "function");
  assert.equal(typeof sdk.SmartSpectraSDK.prototype.useCamera, "function");
  assert.equal(typeof sdk.SmartSpectraSDK.prototype.checkDeviceReadiness, "function");
  assert.deepEqual(sdk.breathingMetrics, [0, 1, 2]);
  assert.ok(sdk.cardioMetrics.includes(15));
  assert.ok(sdk.cardioMetrics.includes(16));
  assert.ok(sdk.cardioMetrics.includes(17));
  assert.equal(sdk.MetricType.PULSE_RATE, 15);
  assert.equal(sdk.MetricType.ARTERIAL_PRESSURE_TRACE, 16);
  assert.equal(sdk.MetricType.HRV, 17);
  assert.equal(sdk.MetricType.TALKING, TALKING_METRIC);
  assert.equal(sdk.SmartSpectraErrorCode.kSustainedLowFrameRate, 14);
  assert.equal(sdk.SmartSpectraErrorCode.kNetworkError, 5);
  assert.equal(sdk.ValidationCode.kFaceTooFar, 14);
  assert.equal(cueFromValidation(sdk.ValidationCode.kFaceTooFar, ""), "moveCloser");
  assert.equal(cueFromValidation(sdk.ValidationCode.kNoFaceFound, ""), "faceCamera");
  assert.equal(cueFromValidation(sdk.ValidationCode.kTooDark, ""), "brighterLight");
  assert.equal(classifySdkError(sdk.SmartSpectraErrorCode.kSustainedLowFrameRate, ""), "session-ended");
  assert.notEqual(
    cueFromValidation(sdk.ValidationCode.kFaceTooFar, ""),
    classifySdkError(sdk.SmartSpectraErrorCode.kSustainedLowFrameRate, ""),
  );

  const info = await describeSdk();
  assert.equal(info.ok, true);
  assert.equal(info.version, sdk.SmartSpectraSDK.version);
  assert.equal(info.decodeMetrics, true);
  assert.equal(info.useFile, true);
  assert.equal(info.useCamera, true);
  assert.deepEqual(info.requested, [0, 1, 2, 15, 17, 13]);
  assert.deepEqual(info.breathingOnly, [0, 1, 2]);
  assert.equal(info.dropped, 16);
  assert.equal(info.requested.includes(16), false);
  assert.equal(info.telemetryOff, true);
  assert.equal(info.fileInterframeMs, 33);
  assert.equal(info.fileMaxMs, 120_000);
  assert.ok(Array.isArray(info.cameras));
  assert.equal("pulse" in info, false);
  assert.equal("breathingRate" in info, false);
  assert.equal("hrv" in info, false);
  const blob = JSON.stringify(info);
  assert.equal(blob.includes("pulseRate"), false);
  assert.equal(blob.includes("\"value\""), false);
  assert.equal(blob.includes("confidence"), false);
  assert.equal(blob.includes("stable"), false);
});

test("file input calls useFile only, and camera input does not", () => {
  const calls = [];
  const fileSdk = {
    useFile(path, options) {
      calls.push(["file", path, options]);
    },
    useCamera() {
      calls.push(["camera"]);
    },
  };
  assert.equal(bindSessionInput(fileSdk, { CameraSelection: {} }, { kind: "file", path: "/tmp/face.mp4" }), "file");
  assert.deepEqual(calls, [["file", "/tmp/face.mp4", { interframeDelayMs: 33, maxDurationMs: 120_000 }]]);

  const cameraCalls = [];
  const cameraSdk = {
    useFile() {
      cameraCalls.push("file");
    },
    useCamera(selection) {
      cameraCalls.push(selection.kind);
    },
  };
  const mode = bindSessionInput(
    cameraSdk,
    { CameraSelection: { default: { kind: "default" }, byId: (id) => ({ kind: "byId", id }) }, cameras: [] },
    { kind: "camera", cameraId: "" },
  );
  assert.equal(mode, "camera");
  assert.deepEqual(cameraCalls, ["default"]);
  assert.equal(cameraCalls.includes("file"), false);
  assert.throws(() => bindSessionInput({}, {}, { kind: "file", path: "/tmp/face.mp4" }), /useFile-missing/);
});
