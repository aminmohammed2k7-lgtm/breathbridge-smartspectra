// @ts-check
/**
 * A video file can be handed to sdk.useFile. This module never invents a reading.
 * A missing path, a URL, or a non-video name stays out of the SDK.
 */

export const VIDEO_EXTENSIONS = Object.freeze([".mp4", ".mov", ".mkv", ".webm", ".avi", ".m4v"]);

/** Passed to useFile so playback is near realtime. This is a request, not a measured frame rate. */
export const FILE_INTERFRAME_MS = 33;

/** Passed to useFile as maxDurationMs. A longer file stops here. Not a measured session length. */
export const FILE_MAX_MS = 120_000;

/**
 * @param {unknown} filePath
 * @returns {boolean}
 */
export function videoExtensionOk(filePath) {
  const name = typeof filePath === "string" ? filePath.trim().toLowerCase() : "";
  const slash = Math.max(name.lastIndexOf("/"), name.lastIndexOf("\\"));
  const base = slash >= 0 ? name.slice(slash + 1) : name;
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return false;
  return VIDEO_EXTENSIONS.includes(base.slice(dot));
}

/**
 * @param {{ path?: unknown, exists?: unknown, isFile?: unknown } | null | undefined} input
 * @returns {{ ok: false, status: "file-missing" | "file-type" } | { ok: true, status: "file-ready", path: string }}
 */
export function recordedFilePlan(input) {
  const path = typeof input?.path === "string" ? input.path.trim() : "";
  if (!path || path.includes("\0")) return { ok: false, status: "file-missing" };
  const windowsDrive = /^[a-z]:[\\/]/i.test(path);
  if (!windowsDrive && /^[a-z][a-z0-9+.-]*:/i.test(path)) return { ok: false, status: "file-type" };
  if (!videoExtensionOk(path)) return { ok: false, status: "file-type" };
  if (input?.exists !== true || input?.isFile !== true) return { ok: false, status: "file-missing" };
  return { ok: true, status: "file-ready", path };
}
