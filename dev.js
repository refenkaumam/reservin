const { spawn } = require("child_process");
const path = require("path");

const isWindows = process.platform === "win32";
const npmCmd = isWindows ? "npm.cmd" : "npm";

function startService(name, cwd) {
  const child = spawn(npmCmd, ["run", "dev"], {
    cwd: path.resolve(__dirname, cwd),
    stdio: "inherit",
    shell: isWindows,
  });

  child.on("exit", (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return child;
}

const backend = startService("backend", "reservin-backend");
const frontend = startService("frontend", "reservin-frontend");

function shutdown() {
  backend.kill("SIGINT");
  frontend.kill("SIGINT");
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
