import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const viteBin = path.join(rootDir, "node_modules", "vite", "bin", "vite.js");

const apiPort = process.env.API_PORT || "3001";
const vitePort = process.env.VITE_PORT || "5173";
const env = { ...process.env, PORT: apiPort, API_PORT: apiPort, VITE_PORT: vitePort };

const server = spawn(process.execPath, ["--watch", path.join(rootDir, "server", "index.js")], {
  cwd: rootDir,
  stdio: "inherit",
  env,
});

const vite = spawn(process.execPath, [viteBin, "--port", vitePort], {
  cwd: rootDir,
  stdio: "inherit",
  env,
});

function shutdown(signal) {
  server.kill(signal);
  vite.kill(signal);
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

server.on("exit", (code) => {
  if (code && code !== 0) {
    vite.kill();
    process.exit(code);
  }
});

vite.on("exit", (code) => {
  server.kill();
  process.exit(code ?? 0);
});
