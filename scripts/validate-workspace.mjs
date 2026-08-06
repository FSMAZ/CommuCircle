/**
 * Workspace integrity check (Epic 00 foundation).
 * Ensures pnpm-workspace.yaml globs and canonical packages resolve.
 */
import { existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const required = [
  { dir: "apps/web", name: "web" },
  { dir: "services/api", name: "api" },
  { dir: "packages/ui", name: "@commucircle/ui" },
  { dir: "packages/domain", name: "@commucircle/domain" },
  { dir: "packages/api-client", name: "@commucircle/api-client" },
  { dir: "packages/config", name: "@commucircle/config" },
];

const workspaceFile = join(root, "pnpm-workspace.yaml");
if (!existsSync(workspaceFile)) {
  console.error("FAIL: pnpm-workspace.yaml missing");
  process.exit(1);
}

const workspaceYaml = readFileSync(workspaceFile, "utf8");
for (const glob of ["apps/*", "packages/*", "services/*"]) {
  if (!workspaceYaml.includes(glob)) {
    console.error(`FAIL: pnpm-workspace.yaml missing glob "${glob}"`);
    process.exit(1);
  }
}

const rootPkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
if (rootPkg.private !== true) {
  console.error("FAIL: root package.json must be private");
  process.exit(1);
}
if (rootPkg.packageManager !== "pnpm@9.15.9") {
  console.error(
    `FAIL: expected packageManager pnpm@9.15.9, got ${rootPkg.packageManager}`,
  );
  process.exit(1);
}

let failed = false;
for (const entry of required) {
  const pkgPath = join(root, entry.dir, "package.json");
  if (!existsSync(pkgPath)) {
    console.error(`FAIL: missing ${entry.dir}/package.json`);
    failed = true;
    continue;
  }
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  if (pkg.name !== entry.name) {
    console.error(
      `FAIL: ${entry.dir} name is "${pkg.name}", expected "${entry.name}"`,
    );
    failed = true;
  }
  if (pkg.private !== true) {
    console.error(`FAIL: ${entry.dir} must be private`);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}

console.log(
  "OK: workspace globs (apps/*, packages/*, services/*) and packages resolve",
);
console.log(`Packages checked: ${required.map((r) => r.name).join(", ")}`);
