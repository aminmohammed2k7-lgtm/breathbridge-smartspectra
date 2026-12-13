import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { classifySdkError } from "../src/stability-gate.mjs";
import {
  RECONNECT_CAP,
  bindSdkErrors,
  breathingFallback,
  consentAccepted,
  createGenerationLock,
  frameToRgba,
  isDecoderMissing,
  reconnectPlan,
  requireDecoder,
} from "./session-policy.mjs";

test("ipc start rejects a session that is missing either consent flag", () => {
  assert.equal(consentAccepted({ adultConfirmed: true, cameraConsent: true }), true);
  assert.equal(consentAccepted({ adultConfirmed: true, cameraConsent: false }), false);
  assert.equal(consentAccepted({ adultConfirmed: false, cameraConsent: true }), false);
  assert.equal(consentAccepted({ adultConfirmed: "true", cameraConsent: true }), false);
  assert.equal(consentAccepted(undefined), false);
  assert.equal(consentAccepted({}), false);
});

test("reconnect stops after the cap and a stale generation cannot restart", () => {
  assert.equal(reconnectPlan(1).action, "retry");
  assert.equal(reconnectPlan(1).status, "reconnecting");
  assert.equal(reconnectPlan(RECONNECT_CAP).action, "retry");
  assert.equal(reconnectPlan(RECONNECT_CAP + 1).action, "give-up");
  assert.equal(reconnectPlan(RECONNECT_CAP + 1).status, "session-error");
  const delays = [];
  for (let count = 1; count <= RECONNECT_CAP; count += 1) {
    const plan = reconnectPlan(count);
    assert.equal(plan.action, "retry");
    if (plan.action === "retry") delays.push(plan.delayMs);
  }
  assert.ok(delays.every((delay, index) => index === 0 || delay >= delays[index - 1]));
  assert.ok(delays.every((delay) => delay <= 8000));

  const lock = createGenerationLock();
  const first = lock.current();
  lock.bump();
  assert.equal(lock.isCurrent(first), false);
  const second = lock.current();
  assert.equal(lock.isCurrent(second), true);
});

test("error 14 does not schedule a reconnect, and a network error does", () => {
  const ended = [];
  const emitter = new EventEmitter();
  bindSdkErrors(emitter, {
    classify: classifySdkError,
    onStatus: (status) => ended.push(status),
    onStop: () => ended.push("stop"),
    onReconnect: () => ended.push("reconnect"),
  });
  emitter.emit("error", 14, "kSustainedLowFrameRate");
  assert.deepEqual(ended, ["session-ended", "stop"]);
  assert.equal(ended.includes("reconnect"), false);

  const again = [];
  const network = new EventEmitter();
  bindSdkErrors(network, {
    classify: classifySdkError,
    onStatus: (status) => again.push(status),
    onStop: () => again.push("stop"),
    onReconnect: () => again.push("reconnect"),
  });
  network.emit("error", 5, "network");
  assert.deepEqual(again, ["reconnect"]);
});

test("configuration falls back to breathing once, then stops", () => {
  assert.equal(
    breathingFallback({ status: "configuration", breathingOnly: false, alreadyUsed: false }),
    true,
  );
  assert.equal(
    breathingFallback({ status: "configuration", breathingOnly: true, alreadyUsed: false }),
    false,
  );
  assert.equal(
    breathingFallback({ status: "configuration", breathingOnly: false, alreadyUsed: true }),
    false,
  );
  assert.equal(
    breathingFallback({ status: "camera-unavailable", breathingOnly: false, alreadyUsed: false }),
    false,
  );
});

test("a missing metrics decoder throws instead of returning the raw buffer", () => {
  assert.throws(() => requireDecoder(undefined), (error) => {
    assert.equal(isDecoderMissing(error), true);
    return true;
  });
  const decode = (buf) => buf;
  assert.equal(requireDecoder(decode), decode);
  assert.equal(isDecoderMissing(new Error("other")), false);
});

test("preview frames are small RGBA buffers, not base64 bitmaps", () => {
  const width = 320;
  const height = 180;
  const stride = width * 3;
  const buf = Buffer.alloc(stride * height, 40);
  buf[2] = 200;
  const frame = frameToRgba(buf, width, height, stride, 0);
  assert.ok(frame);
  assert.ok(frame.width <= 96);
  assert.ok(frame.rgba.length === frame.width * frame.height * 4);
  assert.ok(frame.rgba.length < 80_000);
  assert.equal(frame.rgba[3], 255);
  assert.equal(frameToRgba(buf, 1, 1, 3, 0), null);
});
