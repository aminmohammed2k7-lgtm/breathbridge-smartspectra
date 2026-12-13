import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { TALKING_METRIC } from "../src/stability-gate.mjs";
import { cueFromValidation } from "../src/i18n.mjs";
import { classifySdkError } from "../src/stability-gate.mjs";
import { bindSessionInput, describeSdk } from "./smartspectra-session.mjs";

test("the installed SDK contract is the one this app requests", async () => {
  const sdk = await import("@smartspectra/node-sdk");
  const pkg = JSON.parse(
    readFileSync(new URL("../node_modules/@smartspectra/node-sdk/package.json", import.meta.url), "utf8"),
  );
  assert.equal(sdk.SmartSpectraSDK.version, pkg.version);
  assert.equal(pkg.version, "3.5.0");
  assert.equal(typeof sdk.decodeMetrics, "function");
  assert.equal(typeof sdk.SmartSpectraSDK.prototype.useFile, "function");
  assert.equal(typeof sdk.SmartSpectraSDK.prototype.useCamera, "function");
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
  assert.equal(info.version, "3.5.0");
  assert.equal(info.decodeMetrics, true);
  assert.equal(info.useFile, true);
  assert.equal(info.useCamera, true);
  assert.equal(info.telemetryOff, true);
  assert.equal(info.dropped, 16);
  assert.deepEqual(info.requested, [0, 1, 2, 15, 17, 13]);
  assert.deepEqual(info.breathingOnly, [0, 1, 2]);
  assert.equal(info.requested.includes(16), false);
  assert.ok(Array.isArray(info.cameras));
  assert.equal("pulse" in info, false);
  assert.equal("breathingRate" in info, false);
  assert.equal("hrv" in info, false);
  const blob = JSON.stringify(info);
  assert.equal(blob.includes("confidence"), false);
  assert.equal(blob.includes("stable"), false);
});

test("file input calls useFile only, and camera input never calls useFile", () => {
  const fileCalls = [];
  const fileSdk = {
    useFile(path, options) {
      fileCalls.push([path, options]);
    },
    useCamera() {
      fileCalls.push(["camera"]);
    },
  };
  assert.equal(bindSessionInput(fileSdk, { CameraSelection: {}, cameras: [] }, { kind: "file", path: "/tmp/a.mp4" }), "file");
  assert.deepEqual(fileCalls, [["/tmp/a.mp4", { interframeDelayMs: 33, maxDurationMs: 120000 }]]);

  const cameraCalls = [];
  const cameraSdk = {
    useFile() {
      cameraCalls.push("file");
    },
    useCamera(selection) {
      cameraCalls.push(selection.kind);
    },
  };
  assert.equal(
    bindSessionInput(cameraSdk, { CameraSelection: { default: { kind: "default" }, byId: (id) => ({ kind: "byId", id }) }, cameras: [] }, {
      kind: "camera",
      cameraId: "",
    }),
    "camera",
  );
  assert.equal(cameraCalls.includes("file"), false);
  assert.deepEqual(cameraCalls, ["default"]);
});
