// Copies MapLibre's web-worker bundle into /public so the browser can load it
// from our own origin. MapLibre's ESM build otherwise resolves the worker as a
// sibling of its own (bundled, relocated) file, which breaks under Next.js.
// Runs before `dev` and `build`; the output is gitignored.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

const pkgJsonPath = require.resolve("maplibre-gl/package.json", {
  paths: [webRoot],
});
const { version } = JSON.parse(readFileSync(pkgJsonPath, "utf8"));
const source = join(dirname(pkgJsonPath), "dist", "maplibre-gl-worker.mjs");
const targetDir = join(webRoot, "public", "vendor", "maplibre");
const target = join(targetDir, "maplibre-gl-worker.mjs");

mkdirSync(targetDir, { recursive: true });
copyFileSync(source, target);
console.log(`[maplibre] worker v${version} → public/vendor/maplibre/`);
