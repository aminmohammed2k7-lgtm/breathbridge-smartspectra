import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const electronPath = require("electron");

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
delete env.BREATHBRIDGE_RENDERER_URL;

const child = spawn(electronPath, ["."], {
  stdio: "inherit",
  env,
  windowsHide: true,
});

child.on("error", (error) => {
  console.error("Could not start Electron.", error instanceof Error ? error.message : error);
  process.exit(1);
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
