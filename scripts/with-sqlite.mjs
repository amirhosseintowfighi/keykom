// Runs a package binary (next, tsx) with Node's built-in SQLite enabled.
// Node 22.5–22.12 only exposes node:sqlite behind --experimental-sqlite; newer
// versions have it on by default, so the flag is added only when needed. Doing
// it here keeps builds working on hosts that do not pass NODE_OPTIONS through.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const [bin, ...args] = process.argv.slice(2);
if (!bin) {
  console.error("usage: node scripts/with-sqlite.mjs <next|tsx> [...args]");
  process.exit(1);
}

const env = { ...process.env };
if (!process.getBuiltinModule?.("node:sqlite")) {
  env.NODE_OPTIONS = [env.NODE_OPTIONS, "--experimental-sqlite"].filter(Boolean).join(" ");
}

const require = createRequire(import.meta.url);
const pkgJson = require.resolve(`${bin}/package.json`);
const binField = require(pkgJson).bin;
const entry = path.join(path.dirname(pkgJson), typeof binField === "string" ? binField : binField[bin]);

const child = spawn(process.execPath, [entry, ...args], { stdio: "inherit", env });
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
