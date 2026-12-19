// One-time: download every Squarespace CDN image referenced in src/_data/*.yml
// into src/assets/img/ and point the YAML at the local copy.
// Run by the "Save images from Squarespace" GitHub Action (or `node scripts/fetch-legacy-images.mjs`).
import fs from "node:fs";
import path from "node:path";

const dataDir = "src/_data";
const imgDir = "src/assets/img";
fs.mkdirSync(imgDir, { recursive: true });

const re = /https:\/\/images\.squarespace-cdn\.com\/[^\s"'#]+/g;
let changed = 0;

for (const file of fs.readdirSync(dataDir).filter((f) => /\.ya?ml$/.test(f))) {
  const p = path.join(dataDir, file);
  let text = fs.readFileSync(p, "utf8");
  const urls = [...new Set(text.match(re) || [])];
  for (const url of urls) {
    const clean = url.split("?")[0];
    const base = decodeURIComponent(clean.split("/").pop())
      .toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const id = clean.split("/").slice(-2, -1)[0].slice(0, 8);
    const res = await fetch(clean + "?format=1500w");
    if (!res.ok) { console.error("FAILED", res.status, clean); process.exitCode = 1; continue; }
    const type = res.headers.get("content-type") || "";
    const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
    const name = `${base}-${id}.${ext}`;
    fs.writeFileSync(path.join(imgDir, name), Buffer.from(await res.arrayBuffer()));
    text = text.split(url).join(`/assets/img/${name}`);
    console.log("saved", name);
    changed++;
  }
  fs.writeFileSync(p, text);
}
console.log(changed ? `Saved ${changed} image(s).` : "No Squarespace images left to save.");
