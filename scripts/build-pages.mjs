import { spawnSync } from "node:child_process";
import { copyFileSync, writeFileSync } from "node:fs";

const run = spawnSync(
  process.execPath,
  ["node_modules/vite/bin/vite.js", "build", "--config", "vite.pages.config.ts"],
  { stdio: "inherit", shell: false },
);
if (run.status !== 0) process.exit(run.status ?? 1);
copyFileSync("docs/replay.html", "docs/index.html");
writeFileSync("docs/.nojekyll", "");
