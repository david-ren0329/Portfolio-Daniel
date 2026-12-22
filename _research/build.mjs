// Production build: node _research/build.mjs  →  dist/
// Inlines minified CSS, bundles data.js + main.js into one minified file, strips HTML whitespace.
import { transform } from "esbuild";
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist");
const read = (f) => readFileSync(join(root, f), "utf8");
const js = async (code) => (await transform(code, { loader: "js", minify: true, target: "es2020" })).code.trim();
const css = async (code) => (await transform(code, { loader: "css", minify: true })).code.trim();

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
cpSync(join(root, "assets"), join(out, "assets"), { recursive: true });

const app = await js(`${read("data.js")}\n${read("main.js")}`);
writeFileSync(join(out, "app.js"), app);

let html = read("index.html");
html = html.replace('<link rel="stylesheet" href="style.css">', `<style>${await css(read("style.css"))}</style>`);
html = html.replace(/<script src="data\.js" defer><\/script>\s*<script src="main\.js" defer><\/script>/, '<script src="app.js" defer></script>');

const parts = [];
for (const m of html.matchAll(/<(script|style)([^>]*)>([\s\S]*?)<\/\1>/g)) {
  if (!m[3].trim() || m[2].includes("src=")) continue;
  parts.push([m[0], `<${m[1]}${m[2]}>${m[1] === "script" ? await js(m[3]) : await css(m[3])}</${m[1]}>`]);
}
for (const [a, b] of parts) html = html.replace(a, () => b);

html = html
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/>\s*\n\s*</g, "><")
  .replace(/\n\s*/g, " ")
  .trim();
writeFileSync(join(out, "index.html"), html);

const report = (f) => {
  const b = readFileSync(join(out, f));
  return `${f.padEnd(11)} ${(b.length / 1024).toFixed(1).padStart(6)} KB  (${(gzipSync(b).length / 1024).toFixed(1)} KB gzip)`;
};
console.log(["index.html", "app.js"].map(report).join("\n"));
const src = ["index.html", "style.css", "data.js", "main.js"].reduce((s, f) => s + statSync(join(root, f)).size, 0);
console.log(`source code ${(src / 1024).toFixed(1)} KB → built ${((statSync(join(out, "index.html")).size + statSync(join(out, "app.js")).size) / 1024).toFixed(1)} KB`);
