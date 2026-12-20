import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createMockApi } from "./mock-api.mjs";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const api = createMockApi();
api.listen(0, "127.0.0.1", () => {
  console.log("TAHub local demo only. Use fictional credentials. Accounts reset on exit.");
  const child = spawn(process.execPath, [next, "dev", "--hostname", "127.0.0.1"], {
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_AUTH_MODE: "api", NEXT_PUBLIC_DEMO_AUTH: "1",
      TAHUB_DEMO_PORT: String(api.address().port) },
  });
  const stop = () => { if (!child.killed) child.kill(); };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  child.once("exit", (code) => {
    api.close();
    api.closeAllConnections();
    process.exitCode = code ?? 0;
  });
});
