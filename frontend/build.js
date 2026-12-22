// Frontend build: check the JavaScript for syntax errors, check that every file
// used by index.html exists, then copy the site into dist/.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const src = path.join(__dirname, "public");
const dist = path.join(__dirname, "dist");

for (const file of fs.readdirSync(src).filter((f) => f.endsWith(".js"))) {
  execFileSync(process.execPath, ["--check", path.join(src, file)]);
}

const html = fs.readFileSync(path.join(src, "index.html"), "utf8");
for (const [, file] of html.matchAll(/(?:src|href)="\/([^"]+)"/g)) {
  if (!fs.existsSync(path.join(src, file))) throw new Error("Missing file: " + file);
}

fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(src, dist, { recursive: true });
console.log("Frontend build OK ->", dist);
