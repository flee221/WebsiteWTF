import { cp, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { packageServer } from "@aws-amplifygen3/adapter-nodejs";

const serverDir = path.dirname(fileURLToPath(import.meta.url));
// Gen 3's existing build configuration expects its deployment artifact in dist/.
const outputDir = path.join(serverDir, "dist");

// The adapter traces server dependencies and generates the Gen 3 compute manifest.
// Build from a checkout without local secrets: tracing can include a local .env file.
await packageServer({
  projectRoot: serverDir,
  outputDir,
  servers: { default: { entrypoint: "index.js" } },
});

// These runtime assets are read dynamically, so dependency tracing may not include them.
const appDir = path.join(outputDir, "compute", "default", "app");
await mkdir(path.join(appDir, "data"), { recursive: true });
await cp(path.join(serverDir, "data", "fonts-default.csv"), path.join(appDir, "data", "fonts-default.csv"));
await cp(path.join(serverDir, "..", "Client"), path.join(appDir, "Client"), { recursive: true });
