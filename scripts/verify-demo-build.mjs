// verify-build-budgets.mjs calls this for each production Demo, before upload.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parse } from "parse5";

export async function readDemoBuild(directory) {
  const read = (file) => readFile(resolve(directory, file), "utf8");
  const [html, index, routes] = await Promise.all([
    read("index.html"),
    read("manifest/index.json"),
    read("manifest/routes.json"),
  ]);
  return { html, index: JSON.parse(index), routes: JSON.parse(routes) };
}

function htmlEntries(html) {
  const result = [];
  function visit(node) {
    const attr = (name) => node.attrs?.find((item) => item.name === name)?.value;
    if (node.tagName === "script" && attr("src")) result.push(attr("src"));
    if (node.tagName === "link" && attr("rel") === "stylesheet") result.push(attr("href"));
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(parse(html));
  return result.map((url) => {
    assert.match(url, /^\/(?!\/)/, "Demo entries must resolve from the domain root on deep links");
    return url.slice(1);
  });
}

export function verifyDemoBuild(app, { html, index, routes }, assets, builds) {
  const isPortal = app === "main-a" || app === "main-b";
  assert.equal(index.version, 1, app);
  assert.equal(index.appId, app, app);
  assert.equal(index.environment, "prod", app);
  assert.equal(index.portalCode, isPortal ? app : "default", app);
  assert.match(index.buildId, /^[0-9a-f]{16}$/, app);
  for (const field of ["buildId", "appId", "portalCode", "environment", "selectedCodes"]) {
    assert.deepEqual(routes[field], index[field], `${app}: manifest mismatch for ${field}`);
  }
  assert.deepEqual([...index.selectedCodes].sort(), Object.keys(index.apps).sort(), `${app}: manifest page mismatch`);
  const entries = htmlEntries(html);
  assert.ok(
    entries.some((file) => file.endsWith(".js")),
    `${app}: missing script entry`,
  );
  assert.deepEqual(entries.sort(), [...index.entry].sort(), `${app}: HTML and entry manifest disagree`);
  for (const file of entries) assert.ok(assets.has(file), `${app}: missing entry ${file}`);
  for (const [code, page] of Object.entries(index.apps)) {
    const label = `${app}/${code}`;
    assert.equal(page.code, code, label);
    if (isPortal && page.source === "APP") {
      assert.deepEqual(page.files, [], `${label}: Portal must not bundle APP pages`);
      const child = builds.get(page.appId);
      const childCode = page.appPath?.split(/[?#]/, 1)[0].split("/").at(-1) || code;
      assert.ok(
        child?.index.selectedCodes.includes(childCode),
        `${label}: missing remote page ${page.appId}/${childCode}`,
      );
    } else {
      assert.ok(
        page.files.some((file) => file.endsWith(".js")),
        `${label}: missing page script`,
      );
      for (const file of page.files) assert.ok(assets.has(file), `${label}: missing chunk ${file}`);
    }
  }
}
