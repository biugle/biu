import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyDemoBuild } from "./verify-demo-build.mjs";

function fixture() {
  const routes = {
    appId: "main-a",
    portalCode: "main-a",
    environment: "prod",
    buildId: "0123456789abcdef",
    selectedCodes: ["Home", "Embedded"],
  };
  const index = {
    ...routes,
    version: 1,
    entry: ["main.js", "base.css"],
    apps: {
      Home: { source: "PORTAL", code: "Home", files: ["pages/Home/page.js"] },
      Embedded: { source: "APP", appId: "child", appPath: "/Detail", code: "Embedded", files: [] },
    },
  };
  const html = '<link href="/base.css" rel="stylesheet"><script defer src="/main.js"></script>';
  const assets = new Set([...index.entry, ...index.apps.Home.files]);
  const builds = new Map([["child", { index: { selectedCodes: ["Detail"] } }]]);
  const build = { html, index, routes };
  return { ...build, build, assets, check: () => verifyDemoBuild("main-a", build, assets, builds) };
}

test("Demo checks allow a remote alias and unordered stylesheet/script entries", () => {
  fixture().check();
});

test("Demo checks reject mixed deployments and deep-link-relative scripts", () => {
  const { routes, build, check } = fixture();
  const original = routes.buildId;
  routes.buildId = "other";
  assert.throws(check, /manifest mismatch for buildId/);
  routes.buildId = original;
  build.html = build.html.replace("/main.js", "main.js");
  assert.throws(check, /domain root/);
});

test("Demo checks reject missing entry or lazy assets and stale HTML", () => {
  const { assets, build, check } = fixture();
  assets.delete("pages/Home/page.js");
  assert.throws(check, /missing chunk/);
  assets.delete("main.js");
  assert.throws(check, /missing entry/);
  build.html = build.html.replace("/main.js", "/old.js");
  assert.throws(check, /entry manifest disagree/);
});

test("Portal checks reject bundled APP pages and absent iframe targets", () => {
  const { index, check } = fixture();
  index.apps.Embedded.files.push("main.js");
  assert.throws(check, /must not bundle/);
  index.apps.Embedded.files = [];
  index.apps.Embedded.appPath = "/Missing";
  assert.throws(check, /missing remote page/);
});
