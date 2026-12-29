import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { verifyDocs } from "./verify-doc-links.mjs";

async function fixture(t, files) {
  const root = await mkdtemp(join(tmpdir(), "biu-docs-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    const path = join(root, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
  }
  return verifyDocs(root);
}

test("validates local links, images, reference definitions and Markdown anchors in paired docs", async (t) => {
  const result = await fixture(t, {
    "README.md": '[Docs](docs/) [Start](docs/guide.md?plain=1#开始使用) ![Logo](assets/a%20b.svg "logo")',
    "docs/README.md": "[English](README.en.md)",
    "docs/README.en.md": "[Guide][ref]\n\n[ref]: en/guide.md#using-biu-1",
    "docs/guide.md": '## 开始使用\n[示例](<../assets/a b.svg>)\n<img src="/assets/a%20b.svg">',
    "docs/en/guide.md": '## Using `Biu`\n## Using Biu\n<a id="manual"></a>\n[Jump](#manual)',
    "assets/a b.svg": "<svg/>",
  });
  assert.deepEqual(result, { files: 5, links: 8 });
});

test("ignores external links, code samples, comments and generated files", async (t) => {
  const result = await fixture(t, {
    "README.md": [
      "[External](https://example.test) [CDN](//example.test/image.png) [Mail](mailto:team@example.test)",
      "Inline `[demo](missing.md)` or ``[`demo`](missing.md)``",
      "    [indented](missing.md)",
      "````markdown",
      "```",
      "[nested](missing.md)",
      "````",
      "> ~~~txt",
      "> [sample](missing.md)",
      "> ~~~",
      "<!--",
      "[hidden](missing.md)",
      "-->",
    ].join("\n"),
    "packages/example/dist/README.md": "[built](missing.md)",
    ".biu/foundation/README.md": "[generated](missing.md)",
  });
  assert.deepEqual(result, { files: 1, links: 0 });
});

test("reports every broken target, invalid URL escape and anchor with the source line", async (t) => {
  await assert.rejects(
    fixture(t, {
      "README.md": "# Start\n[Case](readme.md)\n![Image](missing.png)\n[Link](#other)\n[Invalid](%ZZ)",
    }),
    (error) => {
      assert.match(error.message, /README\.md:2 -> readme\.md: missing local target/);
      assert.match(error.message, /README\.md:3 -> missing\.png: missing local target/);
      assert.match(error.message, /README\.md:4 -> #other: missing Markdown anchor/);
      assert.match(error.message, /README\.md:5 -> %ZZ: invalid URL encoding/);
      return true;
    },
  );
});

test("requires the docs index and mirrored pages in both languages", async (t) => {
  await assert.rejects(
    fixture(t, { "docs/README.en.md": "", "docs/start.md": "", "docs/en/deploy.md": "" }),
    (error) => {
      assert.match(error.message, /missing counterpart docs\/README\.md/);
      assert.match(error.message, /missing counterpart docs\/en\/start\.md/);
      assert.match(error.message, /missing counterpart docs\/deploy\.md/);
      return true;
    },
  );
});
