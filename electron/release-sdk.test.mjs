import assert from "node:assert/strict";
import test from "node:test";
import { releaseSdk } from "./smartspectra-session.mjs";

test("shutdown calls destroy and does not hang on stop", async () => {
  let destroyed = 0;
  let stopped = 0;
  const mode = await releaseSdk({
    destroy() {
      destroyed += 1;
    },
    stop() {
      stopped += 1;
      return new Promise(() => {});
    },
  });
  assert.equal(mode, "destroy");
  assert.equal(destroyed, 1);
  assert.equal(stopped, 0);
});

test("a stuck destroy still returns", async () => {
  const started = Date.now();
  const mode = await releaseSdk(
    {
      destroy() {
        return new Promise(() => {});
      },
    },
    40,
  );
  assert.equal(mode, "destroy");
  assert.ok(Date.now() - started < 400);
});

test("stopAsync runs before destroy and a stuck stop still finishes", async () => {
  const order = [];
  const started = Date.now();
  const mode = await releaseSdk(
    {
      stopAsync() {
        order.push("stop");
        return new Promise(() => {});
      },
      destroy() {
        order.push("destroy");
      },
    },
    40,
  );
  assert.equal(mode, "stop-destroy");
  assert.deepEqual(order, ["stop", "destroy"]);
  assert.ok(Date.now() - started < 500);
});

test("missing destroy falls back to stop with a timeout", async () => {
  const started = Date.now();
  let stopped = 0;
  const mode = await releaseSdk(
    {
      stop() {
        stopped += 1;
        return new Promise(() => {});
      },
    },
    40,
  );
  assert.equal(mode, "stop");
  assert.equal(stopped, 1);
  assert.ok(Date.now() - started < 400);
});
