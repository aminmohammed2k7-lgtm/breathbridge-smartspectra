import { app, BrowserWindow, ipcMain, session } from "electron";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvFile } from "./load-env.mjs";
import {
  checkReadiness,
  listCameras,
  shutdownSession,
  startLive,
  stopLive,
} from "./smartspectra-session.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

loadEnvFile(path.join(root, ".env"));

let quitting = false;
let mainWindow = null;
let serverChild = null;
let serverOrigin = "";
let allowUrl = (url) => typeof url === "string" && url.startsWith("data:text/html");
let guardsReady = false;

function reservePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const port = address && typeof address === "object" ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

function forceKill(child) {
  if (!child || child.exitCode != null || child.pid == null) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], { windowsHide: true });
    return;
  }
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    try {
      child.kill("SIGKILL");
    } catch {
      /* already gone */
    }
  }
}

function killManagedServer() {
  const child = serverChild;
  serverChild = null;
  serverOrigin = "";
  if (!child || child.exitCode != null) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      forceKill(child);
      resolve();
    }, 1500);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
    if (process.platform === "win32") {
      const killer = spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], {
        windowsHide: true,
      });
      killer.once("error", () => {
        try {
          child.kill();
        } catch {
          /* already gone */
        }
      });
      return;
    }
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      try {
        child.kill("SIGTERM");
      } catch {
        /* already gone */
      }
    }
  });
}

async function waitUntilUp(url) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (serverChild && serverChild.exitCode != null) return false;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1000) });
      if (response.status < 500) return true;
    } catch {
      /* still starting */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

function runNode(args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, {
      cwd: root,
      stdio: "inherit",
      windowsHide: true,
    });
    child.once("error", () => resolve(1));
    child.once("exit", (code) => resolve(code ?? 1));
  });
}

async function ensureBuilt() {
  const marker = path.join(root, ".vercel", "output", "nitro.json");
  if (existsSync(marker)) return true;
  const code = await runNode([
    path.join(root, "scripts", "with-app-env.mjs"),
    path.join(root, "node_modules", "vite", "bin", "vite.js"),
    "build",
  ]);
  return code === 0 && existsSync(marker);
}

async function startManagedServer() {
  if (serverChild && serverOrigin) return serverOrigin;
  const built = await ensureBuilt();
  if (!built) return "";
  const port = await reservePort();
  const origin = `http://127.0.0.1:${port}`;
  serverChild = spawn(
    process.execPath,
    [
      path.join(root, "scripts", "with-app-env.mjs"),
      path.join(root, "node_modules", "vite", "bin", "vite.js"),
      "preview",
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "--strictPort",
    ],
    {
      cwd: root,
      env: process.env,
      stdio: "inherit",
      windowsHide: true,
      detached: process.platform !== "win32",
    },
  );
  serverOrigin = origin;
  const up = await waitUntilUp(origin);
  if (!up) {
    await killManagedServer();
    return "";
  }
  return origin;
}

function setAllowedOrigin(origin) {
  allowUrl = (url) => {
    if (typeof url === "string" && url.startsWith("data:text/html")) return true;
    if (!origin) return false;
    try {
      return new URL(url).origin === origin;
    } catch {
      return false;
    }
  };
}

function installGuards(origin) {
  setAllowedOrigin(origin);
  if (guardsReady) return;
  guardsReady = true;
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_contents, _permission, callback) => {
    callback(false);
  });
  ses.setPermissionCheckHandler(() => false);
  if (typeof ses.setDevicePermissionHandler === "function") {
    ses.setDevicePermissionHandler(() => false);
  }
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self' http://127.0.0.1:*",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  ses.webRequest.onHeadersReceived((details, callback) => {
    const responseHeaders = { ...details.responseHeaders };
    responseHeaders["Content-Security-Policy"] = [csp];
    callback({ responseHeaders });
  });
}

function trustedSender(event) {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (event.sender !== mainWindow.webContents) return false;
  const frame = event.senderFrame;
  const mainFrame = mainWindow.webContents.mainFrame;
  if (frame && mainFrame && frame !== mainFrame) return false;
  return true;
}

function createWindow(origin) {
  const win = new BrowserWindow({
    width: 1100,
    height: 800,
    minWidth: 390,
    minHeight: 640,
    title: "NefasTide",
    backgroundColor: "#0e1a24",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(here, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      navigateOnDragDrop: false,
    },
  });
  mainWindow = win;
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event, url) => {
    if (!allowUrl(url)) event.preventDefault();
  });
  win.webContents.on("will-redirect", (event, url) => {
    if (!allowUrl(url)) event.preventDefault();
  });
  win.webContents.on("will-attach-webview", (event) => {
    event.preventDefault();
  });

  const fallback = `<!doctype html><html lang="en"><meta charset="utf-8"><title>NefasTide</title><body style="margin:0;background:#0e1a24;color:#e7f2f4;font-family:Georgia,serif"><main style="max-width:36rem;padding:3rem"><h1>NefasTide</h1><p>The companion page did not start. From the project folder, run npm start and leave this window open.</p></main></body></html>`;
  if (!origin) {
    void win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(fallback)}`);
  } else {
    let failed = false;
    win.webContents.on("did-fail-load", () => {
      if (failed) return;
      failed = true;
      void win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(fallback)}`);
    });
    void win.loadURL(origin);
  }

  win.on("closed", () => {
    mainWindow = null;
    void stopLive();
    void killManagedServer();
  });
}

app.whenReady().then(async () => {
  ipcMain.handle("nefastide:cameras", (event) => {
    if (!trustedSender(event)) return { ok: false, cameras: [], message: "rejected" };
    return listCameras();
  });
  ipcMain.handle("nefastide:readiness", (event, opts) => {
    if (!trustedSender(event)) return { ok: false, verdict: "Inconclusive", message: "rejected" };
    return checkReadiness(opts ?? {});
  });
  ipcMain.handle("nefastide:start", (event, opts) => {
    if (!trustedSender(event)) return { ok: false, message: "rejected" };
    return startLive(event.sender, opts ?? {});
  });
  ipcMain.handle("nefastide:stop", (event) => {
    if (!trustedSender(event)) return { ok: false, message: "rejected" };
    return stopLive();
  });

  const origin = await startManagedServer();
  installGuards(origin);
  createWindow(origin);
  app.on("activate", () => {
    if (quitting) return;
    if (BrowserWindow.getAllWindows().length > 0) return;
    void (async () => {
      const next = serverChild && serverOrigin ? serverOrigin : await startManagedServer();
      installGuards(next);
      createWindow(next);
    })();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", (event) => {
  if (quitting) return;
  event.preventDefault();
  quitting = true;
  Promise.all([shutdownSession(), killManagedServer()]).finally(() => app.quit());
});
