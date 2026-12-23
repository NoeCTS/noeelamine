// GitHub Pages serves files, not routes. Give every page of the app its own
// copy of index.html so that /photography and the others answer with 200, and
// a 404.html so that unknown addresses still open the app's own "not found".
import { readFileSync, mkdirSync, writeFileSync, copyFileSync, existsSync } from "node:fs";

const app = readFileSync("src/App.tsx", "utf8");
const routes = [...app.matchAll(/<Route path="\/([^"*]+)"/g)].map((m) => m[1].replace(/\/$/, ""));

for (const route of new Set(routes)) {
  if (route.includes(".") || existsSync(`dist/${route}/index.html`)) continue; // /index.txt is a file name; /nimes has its own pages
  mkdirSync(`dist/${route}`, { recursive: true });
  copyFileSync("dist/index.html", `dist/${route}/index.html`);
}
copyFileSync("dist/index.html", "dist/404.html");
writeFileSync("dist/.nojekyll", "");
console.log("pages:", [...new Set(routes)].join(", "));
