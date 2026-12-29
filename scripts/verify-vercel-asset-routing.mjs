// Mirror the ordered rules used by all six static Demo sites.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { routes } = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
const noCache = "no-cache, no-store, must-revalidate";
const noStore = "no-store, max-age=0, must-revalidate";

function resolveRoute(path, exists) {
  let cache;
  for (const route of routes) {
    if (route.handle === "filesystem") {
      if (exists) return { file: path, cache };
      continue;
    }
    if (!new RegExp(route.src).test(path)) continue;
    cache = route.headers?.["Cache-Control"] ?? cache;
    if (!route.continue) return { file: route.dest ?? route.status, cache };
  }
}

for (const path of ["/", "/index.html", "/manifest/index.json", "/manifest/routes.json"]) {
  assert.deepEqual(resolveRoute(path, true), { file: path, cache: noCache }, path);
}
for (const path of ["/ComponentUIShowcase", "/SystemConfig/SystemBasic/PageA", "/TableCapabilities/TableShowcase/"]) {
  assert.deepEqual(resolveRoute(path, false), { file: "/index.html", cache: noCache }, path);
}
for (const path of [
  "/b46ebfbd.js",
  "/pages/PageA/chunk.mjs",
  "/static/styles.css",
  "/page.js.map",
  "/demo-locale.json",
]) {
  assert.deepEqual(resolveRoute(path, true), { file: path, cache: undefined }, path);
  assert.deepEqual(resolveRoute(path, false), { file: 404, cache: noStore }, path);
}
assert.deepEqual(resolveRoute("/manifest/routes.json", false), { file: 404, cache: noStore });
console.log("[biu] Vercel guard passed: HTML, manifests, deep links, existing and missing assets.");
