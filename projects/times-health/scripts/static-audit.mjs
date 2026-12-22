import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative, extname } from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const ignored = new Set([".git", ".next", ".open-next", "node_modules", "health-qa", "coverage", "dist"]);
const extensions = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".css", ".scss", ".html", ".yml", ".yaml"]);
const failures = [];
let scanned = 0;
const files = [];

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && ignored.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.isFile() && extensions.has(extname(entry.name))) files.push(path);
  }
}
for (const dir of ["app", "scripts", "mobile"]) {
  try { await stat(join(root, dir)); await walk(join(root, dir)); } catch {}
}
for (const file of ["package.json", "next.config.mjs", "open-next.config.ts", "wrangler.jsonc", ".github/workflows/consolidated-qa.yml"]) {
  try { if ((await stat(join(root, file))).isFile()) files.push(join(root, file)); } catch {}
}

for (const file of [...new Set(files)]) {
  const source = await readFile(file, "utf8");
  scanned++;
  const name = relative(root, file);
  const lines = source.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (/^\s*(?:<<<<<<<|=======|>>>>>>>)(?:\s|$)/.test(line)) failures.push(name + ":" + (i + 1) + ": unresolved merge marker");
  });
  if (/on(?:Click|Submit|Change)=\{\s*(?:\(\s*\)|[A-Za-z_$][\w$]*)\s*=>\s*\{\s*\}\s*\}/.test(source)) failures.push(name + ": empty event handler");
  if (/href\s*=\s*["']#["']/.test(source)) failures.push(name + ': placeholder-only link target');
}

const appFiles = files.filter(f => f.includes(join(root, "app") + "/"));
for (const file of appFiles) {
  const source = await readFile(file, "utf8");
  const refs = [...source.matchAll(/(?:src|href)\s*=\s*["'](\/(?:brands|images|assets)\/[^"']+)["']/g)];
  for (const match of refs) {
    const ref = match[1];
    const asset = join(root, "public", ref.replace(/^\//, "").split(/[?#]/)[0]);
    try { await stat(asset); } catch { failures.push(relative(root, file) + ": missing public asset " + ref); }
  }
}

for (const dir of ["public", ".open-next/assets"]) {
  try {
    const entries = await readdir(join(root, dir), { withFileTypes: true });
    if (entries.some(entry => entry.name === ".DS_Store")) failures.push(dir + ": macOS metadata must not be deployed as a public asset");
  } catch {}
}

const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
if (pkg.engines?.node !== "22.x") failures.push("package.json: expected Node.js 22.x engine");
if (!pkg.devDependencies?.["@opennextjs/cloudflare"]) failures.push("package.json: missing OpenNext adapter");
if (!pkg.devDependencies?.wrangler) failures.push("package.json: missing local Wrangler");
if (!pkg.scripts?.deploy?.includes("opennextjs-cloudflare")) failures.push("package.json: deploy must use OpenNext");
const wrangler = await readFile(join(root, "wrangler.jsonc"), "utf8");
if (!wrangler.includes('".open-next/worker.js"')) failures.push("wrangler.jsonc: worker entrypoint must target OpenNext output");
if (!pkg.scripts?.["build:cloudflare"]?.includes("opennextjs-cloudflare build")) failures.push("package.json: missing Cloudflare adapter build");

try {
  const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split(/\r?\n/);
  for (const file of tracked) if (/^\.env(?:\.|$)/.test(file) && !/^\.env\.example$/.test(file)) failures.push("tracked environment file: " + file);
} catch { failures.push("git: unable to inspect tracked files"); }

if (failures.length) {
  console.error("Static audit failed (" + failures.length + " issue(s), " + scanned + " source files scanned):");
  for (const failure of failures) console.error("- " + failure);
  process.exit(1);
}
console.log("Static audit passed: " + scanned + " source files, merge markers, empty controls, local assets and deployment config checked.");
