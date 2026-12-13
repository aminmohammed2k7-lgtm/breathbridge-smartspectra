import assert from "node:assert/strict";
import test from "node:test";
import {
  REDUCED_MOTION_QUERY,
  escapeAction,
  homeBlockNote,
  meterValue,
  prefsWithoutKey,
  spaceKeyAction,
  splitLegacyPrefs,
} from "./a11y.mjs";

test("the tide meter uses a continuous swell, not a binary inhale flag", () => {
  assert.equal(meterValue(0), 0);
  assert.equal(meterValue(0.333), 0.33);
  assert.equal(meterValue(1), 1);
  assert.equal(meterValue(4), 1);
  assert.equal(meterValue(-1), 0);
  assert.equal(meterValue("nope"), 0);
  assert.notEqual(meterValue(0.5), meterValue(0));
});

test("a disabled home action names the reason, and a ready one does not", () => {
  assert.equal(homeBlockNote({ kind: "live", desktop: true, adultOk: false, consent: true }), "adultRequired");
  assert.equal(homeBlockNote({ kind: "live", desktop: true, adultOk: true, consent: false }), "agreeFirst");
  assert.equal(homeBlockNote({ kind: "live", desktop: true, adultOk: true, consent: true }), "");
  assert.equal(homeBlockNote({ kind: "live", desktop: false, adultOk: false, consent: false }), "");
  assert.equal(homeBlockNote({ kind: "file", adultOk: false, fileNamed: true, extensionOk: true }), "adultFile");
  assert.equal(homeBlockNote({ kind: "file", adultOk: true, fileNamed: false, extensionOk: false }), "fileEmpty");
  assert.equal(homeBlockNote({ kind: "file", adultOk: true, fileNamed: true, extensionOk: false }), "fileType");
  assert.equal(homeBlockNote({ kind: "file", adultOk: true, fileNamed: true, extensionOk: true }), "");
});

test("reduced motion uses the standard media query", () => {
  assert.equal(REDUCED_MOTION_QUERY, "(prefers-reduced-motion: reduce)");
});

test("escape closes settings and does not stop the camera while it is open", () => {
  assert.equal(escapeAction(true, "live"), "close-settings");
  assert.equal(escapeAction(true, "home"), "close-settings");
  assert.equal(escapeAction(false, "home"), "idle");
  assert.equal(escapeAction(false, "live"), "stop-session");
  assert.equal(escapeAction(false, "timer"), "stop-session");
});

test("space is prevented outside fields and does not toggle under settings", () => {
  assert.deepEqual(spaceKeyAction({ field: true, settingsOpen: false, homeButton: false }), {
    prevent: false,
    toggle: false,
  });
  assert.deepEqual(spaceKeyAction({ field: false, settingsOpen: true, homeButton: false }), {
    prevent: true,
    toggle: false,
  });
  assert.deepEqual(spaceKeyAction({ field: false, settingsOpen: false, homeButton: true }), {
    prevent: false,
    toggle: false,
  });
  assert.deepEqual(spaceKeyAction({ field: false, settingsOpen: false, homeButton: false }), {
    prevent: true,
    toggle: true,
  });
});

test("saved preferences drop the API key, including a legacy copy", () => {
  const stored = prefsWithoutKey({ locale: "am", apiKey: "secret-key", filePath: "/home/a/clip.mp4", sound: true });
  assert.equal("apiKey" in stored, false);
  assert.equal("filePath" in stored, false);
  assert.equal(stored.locale, "am");
  const legacy = splitLegacyPrefs({ apiKey: "legacy-key", locale: "en" });
  assert.equal(legacy.legacyKey, "legacy-key");
  assert.equal("apiKey" in legacy.prefs, false);
  assert.deepEqual(splitLegacyPrefs(null), { legacyKey: "", prefs: {} });
});
