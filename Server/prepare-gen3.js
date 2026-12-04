import { cp, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { packageServer } from "@aws-amplifygen3/adapter-nodejs";

const serverDir = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(serverDir, "dist");

await packageServer({
  projectRoot: serverDir,
  outputDir,
  servers: { default: { entrypoint: "index.js" } },
});

const appDir = path.join(outputDir, "compute", "default", "app");
await mkdir(path.join(appDir, "data"), { recursive: true });
await cp(path.join(serverDir, "data", "fonts-default.csv"), path.join(appDir, "data", "fonts-default.csv"));
await cp(path.join(serverDir, "..", "Client"), path.join(appDir, "Client"), { recursive: true });
