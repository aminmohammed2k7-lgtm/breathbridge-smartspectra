import assert from "node:assert/strict";
import test from "node:test";
import { FILE_INTERFRAME_MS, FILE_MAX_MS, recordedFilePlan, VIDEO_EXTENSIONS, videoExtensionOk } from "./recorded-file.mjs";

test("a video on disk can be handed to the SDK, and nothing else can", () => {
  const ready = recordedFilePlan({ path: "/tmp/session.mp4", exists: true, isFile: true });
  assert.equal(ready.ok, true);
  if (ready.ok) assert.equal(ready.path, "/tmp/session.mp4");
  assert.equal(recordedFilePlan({ path: "C:\\clips\\face.mov", exists: true, isFile: true }).ok, true);
  assert.equal(recordedFilePlan({ path: "", exists: true, isFile: true }).status, "file-missing");
  assert.equal(recordedFilePlan({ path: "/tmp/session.mp4", exists: false, isFile: false }).status, "file-missing");
  assert.equal(recordedFilePlan({ path: "/tmp/session.mp4", exists: true, isFile: false }).status, "file-missing");
  assert.equal(recordedFilePlan({ path: "https://example.com/a.mp4", exists: true, isFile: true }).status, "file-type");
  assert.equal(recordedFilePlan({ path: "/tmp/notes.txt", exists: true, isFile: true }).status, "file-type");
  assert.equal(recordedFilePlan({ path: "/tmp/a.mp4\0.mov", exists: true, isFile: true }).status, "file-missing");
  for (const ext of VIDEO_EXTENSIONS) assert.equal(videoExtensionOk(`/tmp/clip${ext}`), true);
  assert.equal(videoExtensionOk("/tmp/.mp4"), false);
  assert.equal(FILE_INTERFRAME_MS, 33);
  assert.equal(FILE_MAX_MS, 120_000);
});

test("file playback numbers are requests, not a measured rate or length", () => {
  assert.equal(FILE_INTERFRAME_MS, 33);
  assert.equal(FILE_MAX_MS, 120_000);
  const blob = JSON.stringify({ FILE_INTERFRAME_MS, FILE_MAX_MS });
  assert.equal(blob.includes("pulse"), false);
  assert.equal(blob.includes("fps"), false);
});

test("the file plan has no pulse, breathing, or rhythm number", () => {
  const plan = recordedFilePlan({ path: "/tmp/session.webm", exists: true, isFile: true });
  const blob = JSON.stringify(plan);
  assert.equal(blob.includes("pulse"), false);
  assert.equal(blob.includes("hrv"), false);
  assert.equal(blob.includes("confidence"), false);
  assert.equal(blob.includes("stable"), false);
});
