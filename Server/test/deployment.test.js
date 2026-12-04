import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(serverDir, "dist");

test("Gen 3 artifact serves the application on the platform endpoint", { timeout: 15000 }, async () => {
  const manifest = JSON.parse(await readFile(path.join(outputDir, "deployment-manifest.json"), "utf8"));
  assert.equal(manifest.compute.default.directory, "compute/default");
  assert.equal(manifest.routes[0].target.computeName, "default");

  // Reserve an available port to simulate the address supplied by the Gen 3 runtime.
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));

  const child = spawn(process.execPath, ["index.js"], {
    cwd: path.join(outputDir, "compute", "default"),
    env: {
      ...process.env,
      AWS_LAMBDA_HTTP_ENDPOINT: `127.0.0.1:${port}`,
      FONT_DATA_PATH: path.join(tmpdir(), `wtf-test-${randomUUID()}.csv`),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });

  try {
    const deadline = Date.now() + 10000;
    let response;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) throw new Error(`Server exited: ${output}`);
      try {
        response = await fetch(`http://127.0.0.1:${port}/`);
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    }
    assert.ok(response?.ok, `Home page unavailable: ${output}`);
    assert.match(await response.text(), /<html/i);
    assert.equal((await fetch(`http://127.0.0.1:${port}/styles.css`)).status, 200);
    const search = await fetch(`http://127.0.0.1:${port}/searchFont`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ font: "Roboto" }),
    });
    assert.equal((await search.json()).Family, "roboto");
  } finally {
    child.kill("SIGTERM");
    if (child.exitCode === null && child.signalCode === null) await once(child, "exit");
  }
});
