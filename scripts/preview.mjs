// Rewrites a PREVIEW_BUILD static export so every asset path is relative.
// Usage: PREVIEW_BUILD=1 npm run build && node scripts/preview.mjs
import { renameSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? "out";
const walk = (d) =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

for (const file of walk(root)) {
  if (!/\.(html|js|css|txt)$/.test(file)) continue;
  let s = readFileSync(file, "utf8");
  if (!s.includes("/__AP__")) continue;
  s = file.endsWith(".css")
    ? s.replaceAll("/__AP__/_next/static/", "../")
    : s.replaceAll("/__AP__/_next/", "./assets/");
  writeFileSync(file, s);
}
// Hosts that reserve names starting with "_" get the assets under assets/.
renameSync(join(root, "_next"), join(root, "assets"));
console.log("preview paths rewritten in", root);
