import {
  classifySdkError,
  metricsForSession,
  normalizeReadiness,
  selectCamera,
} from "../src/stability-gate.mjs";
import { CAMERA_FRAME_HZ, SIGNAL_WINDOW_NS, signalRateLow, signalRateOrIdle } from "../src/signal-rate.mjs";

let sdk = null;
let sender = null;
let retryTimer = null;
let retryCount = 0;
let breathingOnlyRetryUsed = false;
let generation = 0;
let sdkLive = false;
let liveOpts = { apiKey: "", cameraId: "", breathingOnly: false };
let chain = Promise.resolve();
let probing = false;
let lastVerdict = "";
/** @type {bigint[]} */
let signalStamps = [];
let signalStarted = 0n;
let lastRateEmit = 0n;
/** @type {bigint[]} */
let frameStamps = [];
let frameStarted = 0n;
let frameLow = false;
let rateTimer = null;

function resetSignalClock() {
  signalStamps = [];
  signalStarted = 0n;
  lastRateEmit = 0n;
  frameStamps = [];
  frameStarted = 0n;
  frameLow = false;
  if (rateTimer) clearInterval(rateTimer);
  rateTimer = null;
}

function pruneStamps(stamps, now) {
  const start = now - SIGNAL_WINDOW_NS;
  while (stamps.length > 0 && stamps[0] <= start) stamps.shift();
}

function publishSignal(now) {
  const hz = signalRateOrIdle(signalStamps, now, signalStarted);
  const low = signalRateLow(hz);
  if (lastRateEmit !== 0n && now - lastRateEmit < 250_000_000n) return;
  lastRateEmit = now;
  send({ type: "signal-rate", hz, low });
}

function publishFrames(now) {
  const hz = signalRateOrIdle(frameStamps, now, frameStarted);
  const low = signalRateLow(hz, CAMERA_FRAME_HZ);
  if (low && !frameLow) {
    frameLow = true;
    send({ type: "status", status: "low-fps" });
  } else if (hz != null && !low) {
    frameLow = false;
  }
}

function noteSignalFrame() {
  const now = process.hrtime.bigint();
  if (signalStarted === 0n) signalStarted = now;
  signalStamps.push(now);
  pruneStamps(signalStamps, now);
  publishSignal(now);
}

function noteCameraFrame() {
  const now = process.hrtime.bigint();
  if (frameStarted === 0n) frameStarted = now;
  frameStamps.push(now);
  pruneStamps(frameStamps, now);
  publishFrames(now);
}

function armSignalWatch() {
  if (rateTimer) return;
  const now = process.hrtime.bigint();
  if (signalStarted === 0n) signalStarted = now;
  if (frameStarted === 0n) frameStarted = now;
  rateTimer = setInterval(() => {
    if (!sdkLive) return;
    const tick = process.hrtime.bigint();
    pruneStamps(signalStamps, tick);
    pruneStamps(frameStamps, tick);
    publishSignal(tick);
    publishFrames(tick);
  }, 500);
}

function exclusive(task) {
  const run = chain.then(task, task);
  chain = run.then(
    () => {},
    () => {},
  );
  return run;
}

function send(payload) {
  if (!sender || sender.isDestroyed()) return;
  sender.send("nefastide:event", payload);
}

function clearRetry() {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
}

function asNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  if (value && typeof value === "object" && typeof value.toNumber === "function") {
    const parsed = value.toNumber();
    return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
}
/**
 * @param {unknown} point
 */
function plainPoint(point) {
  if (!point || typeof point !== "object") return null;
  const source = /** @type {Record<string, unknown>} */ (point);
  /** @type {Record<string, number | boolean>} */
  const out = {};
  for (const key of ["value", "rmssd", "confidence"]) {
    const num = asNumber(source[key]);
    if (Number.isFinite(num)) out[key] = num;
  }
  if (typeof source.stable === "boolean") out.stable = source.stable;
  const ts = asNumber(source.timestamp ?? source.timestampUs ?? source.t);
  if (Number.isFinite(ts)) out.timestampUs = ts;
  return Object.keys(out).length ? out : null;
}

/**
 * @param {unknown} series
 */
function plainSeries(series) {
  if (Array.isArray(series)) {
    return series
      .slice(-24)
      .map((point) => plainPoint(point))
      .filter((point) => point != null);
  }
  const one = plainPoint(series);
  return one ? [one] : [];
}

/**
 * Keep only the supported breathing and pulse fields. Drop anything else.
 * @param {unknown} decoded
 */
export function plainMetrics(decoded) {
  if (!decoded || typeof decoded !== "object") return null;
  const root =
    typeof /** @type {{ toJSON?: () => unknown }} */ (decoded).toJSON === "function"
      ? /** @type {{ toJSON: () => unknown }} */ (decoded).toJSON()
      : decoded;
  if (!root || typeof root !== "object") return null;
  const body = /** @type {Record<string, any>} */ (root);
  const breathing = body.breathing && typeof body.breathing === "object" ? body.breathing : {};
  const cardio = body.cardio && typeof body.cardio === "object" ? body.cardio : {};
  return {
    breathing: {
      upperTrace: plainSeries(breathing.upperTrace),
      lowerTrace: plainSeries(breathing.lowerTrace),
      rate: plainSeries(breathing.rate),
    },
    cardio: {
      pulseRate: plainSeries(cardio.pulseRate),
      hrv: plainSeries(cardio.hrv),
    },
    talking: latestTalking(body.face),
  };
}

/**
 * Latest face.talking sample, if the SDK included one. Not requested as its own metric.
 * @param {unknown} face
 */
function latestTalking(face) {
  if (!face || typeof face !== "object") return false;
  const series = /** @type {{ talking?: unknown }} */ (face).talking;
  if (!Array.isArray(series) || series.length === 0) return false;
  const last = series[series.length - 1];
  return Boolean(last && typeof last === "object" && /** @type {{ detected?: unknown }} */ (last).detected === true);
}

/**
 * @param {string} passed
 */
function resolveKey(passed) {
  const fromSettings = typeof passed === "string" ? passed.trim() : "";
  if (fromSettings) return fromSettings;
  return String(process.env.SMARTSPECTRA_API_KEY ?? "").trim();
}

async function loadSdk() {
  const sdkMod = await import("@smartspectra/node-sdk");
  let decodeMetrics = sdkMod.decodeMetrics;
  if (typeof decodeMetrics !== "function") {
    try {
      const messages = await import("@smartspectra/node-sdk/messages");
      decodeMetrics = messages.decodeMetrics;
    } catch {
      decodeMetrics = (buf) => buf;
    }
  }
  return { sdkMod, decodeMetrics };
}

function bundlePair(sdkMod, breathingOnly) {
  const breathingMetrics = sdkMod.breathingMetrics ?? [];
  const cardioMetrics = sdkMod.cardioMetrics ?? [];
  return metricsForSession({ breathingMetrics, cardioMetrics }, breathingOnly);
}

/**
 * Windows laptops fail CameraSelection.front and CameraSelection.back
 * with kInputUnavailable. Only byId (from availableCameras) or default.
 * @param {any} instance
 * @param {any} CameraSelection
 * @param {any[]} cameras
 * @param {string} preferredId
 */
function applySafeCamera(instance, CameraSelection, cameras, preferredId) {
  const selection = selectCamera(cameras, preferredId);
  const options = { width: 1280, height: 720, fps: 30 };
  if (selection.mode === "byId" && selection.id) {
    instance.useCamera(CameraSelection.byId(selection.id), options);
    return;
  }
  instance.useCamera(CameraSelection.default, options);
}

/**
 * Stop the camera first, then destroy. Each step is bounded so Esc returns in under a second.
 * A hanging stopAsync cannot block destroy. If destroy is missing, stop is the fallback.
 * @param {any} instance
 * @param {number} [timeoutMs]
 * @returns {Promise<"empty" | "destroy" | "stop" | "stop-destroy" | "none">}
 */
export async function releaseSdk(instance, timeoutMs = 450) {
  if (!instance) return "empty";
  const ms = Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 450;
  const stopAsync = typeof instance.stopAsync === "function" ? instance.stopAsync.bind(instance) : null;
  const stop = typeof instance.stop === "function" ? instance.stop.bind(instance) : null;
  const destroy = typeof instance.destroy === "function" ? instance.destroy.bind(instance) : null;
  if (stopAsync) await runBounded(stopAsync, ms);
  if (destroy) {
    await runBounded(destroy, ms);
    return stopAsync ? "stop-destroy" : "destroy";
  }
  if (!stopAsync && stop) {
    await runBounded(stop, ms);
    return "stop";
  }
  return stopAsync ? "stop" : "none";
}

/**
 * @param {() => unknown} fn
 * @param {number} timeoutMs
 */
function runBounded(fn, timeoutMs) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(undefined);
    };
    const timer = setTimeout(finish, timeoutMs);
    try {
      Promise.resolve()
        .then(() => fn())
        .then(finish, finish);
    } catch {
      finish();
    }
  });
}

async function destroySdk(instance) {
  await releaseSdk(instance);
}

function watchErrors(instance) {
  instance.on?.("error", (code, message) => {
    if (sdk !== instance) return;
    const status = classifySdkError(code, message);
    if (status === "session-ended") {
      send({ type: "status", status: "session-ended" });
      void stopLiveUnlocked({ silent: true });
      return;
    }
    if (status === "reconnecting") {
      scheduleReconnect();
      return;
    }
    if (status === "low-fps") {
      send({ type: "status", status: "low-fps" });
      return;
    }
    send({ type: "status", status });
    if (
      status === "configuration" ||
      status === "camera-unavailable" ||
      status === "key-rejected" ||
      status === "credits"
    ) {
      void stopLiveUnlocked({ silent: true });
    }
  });
}

function scheduleReconnect() {
  clearRetry();
  const ticket = generation;
  retryCount += 1;
  if (retryCount > 6) {
    send({ type: "status", status: "session-error" });
    void stopLiveUnlocked();
    return;
  }
  send({ type: "status", status: "reconnecting" });
  const delay = Math.min(8000, 1500 * retryCount);
  retryTimer = setTimeout(() => {
    void exclusive(async () => {
      if (ticket !== generation) return;
      try {
        await restartSession();
        if (ticket !== generation) return;
        retryCount = 0;
        send({ type: "status", status: "reconnected" });
      } catch {
        if (ticket !== generation) return;
        scheduleReconnect();
      }
    });
  }, delay);
}

async function restartSession() {
  const opts = { ...liveOpts };
  const previous = sdk;
  sdk = null;
  sdkLive = true;
  await destroySdk(previous);
  if (!sdkLive) return;
  if (!opts.apiKey) throw new Error("key-missing");
  const started = await openSession(opts.apiKey, opts.cameraId, opts.breathingOnly);
  if (!started.ok) throw new Error(started.message || "restart-failed");
}

function wire(instance, decodeMetrics) {
  watchErrors(instance);
  instance.on?.("validationStatus", (code, timestampUs, hint) => {
    send({
      type: "validation",
      code: typeof code === "number" || typeof code === "string" ? code : String(code?.name ?? code?.code ?? ""),
      timestampUs: Number(timestampUs) || 0,
      hint: typeof hint === "string" ? hint : "",
    });
  });
  instance.on?.("processingStatus", (status) => {
    if (status === 3) send({ type: "status", status: "running" });
  });
  instance.on?.("metrics", (buf, timestampUs) => {
    let decoded = buf;
    try {
      if (buf && (Buffer.isBuffer(buf) || buf instanceof Uint8Array)) decoded = decodeMetrics(buf);
    } catch {
      return;
    }
    const frame = plainMetrics(decoded);
    if (!frame) return;
    noteSignalFrame();
    send({ type: "metrics", frame, timestampUs: Number(timestampUs) || 0 });
  });
  instance.on?.("frameSentThrough", (sent) => {
    if (sent === true) noteCameraFrame();
  });
  let lastPreview = 0;
  instance.on?.("videoOutput", (buf, width, height, stride, pixelFormat) => {
    const now = Date.now();
    if (now - lastPreview < 500) return;
    const dataUrl = previewFromFrame(buf, width, height, stride, pixelFormat);
    if (!dataUrl) return;
    lastPreview = now;
    send({ type: "preview", dataUrl });
  });
}

function previewFromFrame(buf, width, height, stride, pixelFormat) {
  const format = Number(pixelFormat);
  const channels = format === 2 || format === 3 ? 4 : format === 0 || format === 1 ? 3 : 0;
  if (!channels || width < 2 || height < 2) return "";
  const bytes = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  const scale = Math.max(1, Math.ceil(width / 96));
  const outW = Math.max(1, Math.floor(width / scale));
  const outH = Math.max(1, Math.floor(height / scale));
  const rgb = Buffer.alloc(outW * outH * 3);
  const bgr = format === 1 || format === 3;
  for (let y = 0; y < outH; y += 1) {
    for (let x = 0; x < outW; x += 1) {
      const src = y * scale * stride + x * scale * channels;
      if (src + 2 >= bytes.length) continue;
      const di = (y * outW + x) * 3;
      if (bgr) {
        rgb[di] = bytes[src + 2] ?? 0;
        rgb[di + 1] = bytes[src + 1] ?? 0;
        rgb[di + 2] = bytes[src] ?? 0;
      } else {
        rgb[di] = bytes[src] ?? 0;
        rgb[di + 1] = bytes[src + 1] ?? 0;
        rgb[di + 2] = bytes[src + 2] ?? 0;
      }
    }
  }
  return rgbToBmpDataUrl(rgb, outW, outH);
}

function rgbToBmpDataUrl(rgb, width, height) {
  const rowStride = Math.ceil((width * 3) / 4) * 4;
  const header = 54;
  const file = Buffer.alloc(header + rowStride * height);
  file.write("BM", 0);
  file.writeUInt32LE(file.length, 2);
  file.writeUInt32LE(header, 10);
  file.writeUInt32LE(40, 14);
  file.writeInt32LE(width, 18);
  file.writeInt32LE(height, 22);
  file.writeUInt16LE(1, 26);
  file.writeUInt16LE(24, 28);
  for (let y = 0; y < height; y += 1) {
    const srcY = height - 1 - y;
    for (let x = 0; x < width; x += 1) {
      const si = (srcY * width + x) * 3;
      const di = header + y * rowStride + x * 3;
      file[di] = rgb[si + 2] ?? 0;
      file[di + 1] = rgb[si + 1] ?? 0;
      file[di + 2] = rgb[si] ?? 0;
    }
  }
  const dataUrl = `data:image/bmp;base64,${file.toString("base64")}`;
  return dataUrl.length < 180_000 ? dataUrl : "";
}

export async function listCameras() {
  try {
    const { sdkMod } = await loadSdk();
    const discovered = sdkMod.SmartSpectraSDK.availableCameras?.() ?? [];
    const cameras = Array.isArray(discovered)
      ? discovered
          .filter((camera) => camera && typeof camera.id === "string")
          .map((camera) => ({ id: camera.id, name: camera.name ?? null }))
      : [];
    return { ok: true, cameras };
  } catch {
    return { ok: false, cameras: [], message: "sdk-missing" };
  }
}

/**
 * @param {{ apiKey?: string, breathingOnly?: boolean }} [opts]
 */
export function checkReadiness(opts = {}) {
  return exclusive(() => probeReadiness(opts));
}

async function readVerdict(instance) {
  if (!instance || typeof instance.checkDeviceReadiness !== "function") {
    return lastVerdict || "Inconclusive";
  }
  try {
    const result = await Promise.race([
      instance.checkDeviceReadiness(),
      new Promise((_, reject) => {
        setTimeout(() => reject(new Error("readiness-timeout")), 8000);
      }),
    ]);
    const verdict = normalizeReadiness(result);
    lastVerdict = verdict;
    return verdict;
  } catch {
    return lastVerdict || "Inconclusive";
  }
}

/**
 * @param {{ apiKey?: string, breathingOnly?: boolean }} opts
 */
async function probeReadiness(opts) {
  const apiKey = resolveKey(opts.apiKey ?? "");
  if (!apiKey) return { ok: false, verdict: "Inconclusive", message: "key-missing" };
  if (sdk) {
    const verdict = await readVerdict(sdk);
    return { ok: true, verdict };
  }
  if (sdkLive || probing) return { ok: true, verdict: lastVerdict || "Inconclusive" };
  let instance = null;
  probing = true;
  try {
    const { sdkMod } = await loadSdk();
    if (sdk || sdkLive) {
      const verdict = sdk ? await readVerdict(sdk) : lastVerdict || "Inconclusive";
      return { ok: true, verdict };
    }
    const requestedMetrics = bundlePair(sdkMod, Boolean(opts.breathingOnly));
    instance = new sdkMod.SmartSpectraSDK({
      apiKey,
      requestedMetrics,
      enableTelemetry: false,
    });
    const verdict = await readVerdict(instance);
    return { ok: true, verdict };
  } catch (error) {
    const status = classifySdkError(
      /** @type {{ code?: unknown }} */ (error)?.code,
      /** @type {{ message?: unknown }} */ (error)?.message,
    );
    return {
      ok: false,
      verdict: status === "configuration" ? "Blocked" : "Inconclusive",
      message: status,
    };
  } finally {
    await destroySdk(instance);
    probing = false;
  }
}

/**
 * @param {import('electron').WebContents} webContents
 * @param {{ apiKey?: string, cameraId?: string, breathingOnly?: boolean }} opts
 */
export function startLive(webContents, opts = {}) {
  return exclusive(() => startLiveUnlocked(webContents, opts));
}

/**
 * @param {import('electron').WebContents} webContents
 * @param {{ apiKey?: string, cameraId?: string, breathingOnly?: boolean }} opts
 */
async function startLiveUnlocked(webContents, opts = {}) {
  await stopLiveUnlocked({ silent: true });
  sender = webContents;
  retryCount = 0;
  breathingOnlyRetryUsed = false;
  const apiKey = resolveKey(opts.apiKey ?? "");
  const cameraId = typeof opts.cameraId === "string" ? opts.cameraId : "";
  const breathingOnly = Boolean(opts.breathingOnly);
  liveOpts = { apiKey, cameraId, breathingOnly };
  if (!apiKey) {
    send({ type: "status", status: "key-missing" });
    return { ok: false, message: "key-missing" };
  }
  try {
    return await openSession(apiKey, cameraId, breathingOnly);
  } catch (error) {
    const status = classifySdkError(
      /** @type {{ code?: unknown }} */ (error)?.code,
      /** @type {{ message?: unknown }} */ (error)?.message,
    );
    if (status === "configuration" && !breathingOnly && !breathingOnlyRetryUsed) {
      breathingOnlyRetryUsed = true;
      liveOpts = { apiKey, cameraId, breathingOnly: true };
      await destroySdk(sdk);
      sdk = null;
      try {
        const started = await openSession(apiKey, cameraId, true);
        send({ type: "status", status: "breathing-only" });
        return started;
      } catch {
        send({ type: "status", status: "configuration" });
        await stopLiveUnlocked({ silent: true });
        return { ok: false, message: "configuration" };
      }
    }
    send({ type: "status", status });
    await stopLiveUnlocked({ silent: true });
    return { ok: false, message: status };
  }
}

async function openSession(apiKey, cameraId, breathingOnly) {
  sdkLive = true;
  liveOpts = { apiKey, cameraId, breathingOnly };
  while (probing && sdkLive) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  if (!sdkLive) return { ok: false, message: "stopped" };
  const { sdkMod, decodeMetrics } = await loadSdk();
  if (!sdkLive) return { ok: false, message: "stopped" };
  const requestedMetrics = bundlePair(sdkMod, breathingOnly);
  const instance = new sdkMod.SmartSpectraSDK({
    apiKey,
    requestedMetrics,
    enableTelemetry: false,
  });
  sdk = instance;
  wire(instance, decodeMetrics);
  const cameras = sdkMod.SmartSpectraSDK.availableCameras?.() ?? [];
  applySafeCamera(instance, sdkMod.CameraSelection, cameras, cameraId);
  if (!sdkLive || sdk !== instance) {
    await destroySdk(instance);
    if (sdk === instance) sdk = null;
    return { ok: false, message: "stopped" };
  }
  if (typeof instance.startAsync === "function") await instance.startAsync();
  else if (typeof instance.start === "function") await instance.start();
  if (!sdkLive || sdk !== instance) {
    await destroySdk(instance);
    if (sdk === instance) sdk = null;
    return { ok: false, message: "stopped" };
  }
  send({ type: "status", status: "running" });
  armSignalWatch();
  return { ok: true };
}

/**
 * @param {{ silent?: boolean, keepSender?: boolean }} [opts]
 */
export function stopLive(opts = {}) {
  return exclusive(() => stopLiveUnlocked(opts));
}

/**
 * @param {{ silent?: boolean, keepSender?: boolean }} [opts]
 */
async function stopLiveUnlocked(opts = {}) {
  generation += 1;
  clearRetry();
  resetSignalClock();
  const current = sdk;
  sdk = null;
  sdkLive = false;
  if (!opts.silent && sender && !sender.isDestroyed()) {
    sender.send("nefastide:event", { type: "stopped" });
  }
  await destroySdk(current);
  if (!opts.keepSender) sender = null;
  return { ok: true };
}

export function shutdownSession() {
  return exclusive(() => stopLiveUnlocked());
}
