// Verify repository Markdown without fetching public URLs or requiring a build.
import { readdir, readFile } from "node:fs/promises";
import { posix, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const skipped = new Set([
  ".git",
  ".biu",
  ".cache",
  ".pnpm-store",
  ".rsbuild-cache",
  ".turbo",
  ".vercel",
  "coverage",
  "dist",
  "node_modules",
  "playwright-report",
  "test-results",
]);

// Use exact, repository-relative names so case errors also fail on macOS.
async function inventory(root, directory = ".", paths = new Set(["."])) {
  for (const entry of await readdir(resolve(root, directory), { withFileTypes: true })) {
    const path = posix.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (skipped.has(entry.name) || entry.name.startsWith(".scenario-work") || path === ".husky/_") continue;
      paths.add(path);
      await inventory(root, path, paths);
    } else if (entry.isFile()) paths.add(path);
  }
  return paths;
}

function parseMarkdown(source) {
  const anchors = new Set();
  const links = [];
  let fence;
  const lines = source.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, " ")).split(/\r?\n/);
  for (const [index, raw] of lines.entries()) {
    const line = raw.replace(/^(?: {0,3}> ?)+/, "");
    if (fence) {
      if (fence.test(line)) fence = undefined;
      continue;
    }
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (marker) {
      fence = new RegExp("^ {0,3}" + marker[0] + "{" + marker.length + ",}\\s*$");
      continue;
    }
    if (/^(?: {4}|\t)/.test(line)) continue;
    const heading = line.match(/^ {0,3}#{1,6}\s+(.+)/)?.[1];
    if (heading) {
      const base = heading
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/\s+#+\s*$/, "")
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}_ -]/gu, "")
        .replaceAll(" ", "-");
      let slug = base;
      for (let suffix = 1; anchors.has(slug); suffix++) slug = base + "-" + suffix;
      anchors.add(slug);
    }
    const prose = line.replace(/(`+).*?\1/g, "code");
    for (const match of prose.matchAll(/<(?:a|span)\b[^>]*?\b(?:name|id)=["']([^"']+)["']/gi)) anchors.add(match[1]);
    // Inline links, images, and reference definitions. Support angle-bracket
    // destinations, one balanced pair of parentheses and optional titles.
    const destinations = /(?:\[[^\]]*\]\(\s*|^ {0,3}\[[^\]]+\]:\s*)(?:<([^>]+)>|((?:[^\s()]|\([^()]*\))+))/g;
    for (const match of prose.matchAll(destinations)) links.push({ line: index + 1, href: match[1] ?? match[2] });
    for (const match of prose.matchAll(/<(?:a|img)\b[^>]*?\b(?:href|src)=["']([^"']+)["']/gi))
      links.push({ line: index + 1, href: match[1] });
  }
  return { anchors, links };
}

function counterpart(path) {
  if (path === "docs/README.md") return "docs/README.en.md";
  if (path === "docs/README.en.md") return "docs/README.md";
  if (path.startsWith("docs/en/")) return path.replace(/^docs\/en\//, "docs/");
  if (path.startsWith("docs/")) return path.replace(/^docs\//, "docs/en/");
}

export async function verifyDocs(root) {
  const paths = await inventory(root);
  const documents = new Map();
  for (const path of paths) {
    if (/\.md$/i.test(path)) documents.set(path, parseMarkdown(await readFile(resolve(root, path), "utf8")));
  }
  const failures = [];
  let checked = 0;
  for (const [path, { links }] of documents) {
    const pair = counterpart(path);
    if (pair && !documents.has(pair)) failures.push(`${path}: missing counterpart ${pair}`);
    for (const { line, href } of links) {
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) continue;
      checked++;
      const location = `${path}:${line} -> ${href}`;
      try {
        const [relativePath, hash] = href.split("#");
        const decoded = decodeURIComponent(relativePath.split("?")[0]);
        const target = !decoded
          ? path
          : posix.join(decoded.startsWith("/") ? "." : posix.dirname(path), decoded).replace(/\/$/, "");
        if (!paths.has(target)) failures.push(`${location}: missing local target`);
        else if (hash && documents.has(target) && !documents.get(target).anchors.has(decodeURIComponent(hash)))
          failures.push(`${location}: missing Markdown anchor`);
      } catch (error) {
        if (!(error instanceof URIError)) throw error;
        failures.push(`${location}: invalid URL encoding`);
      }
    }
  }
  if (failures.length) throw new Error(`Markdown verification failed:\n- ${failures.join("\n- ")}`);
  return { files: documents.size, links: checked };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { files, links } = await verifyDocs(fileURLToPath(new URL("..", import.meta.url)));
  console.log(`[biu] verified ${files} Markdown files, ${links} local links and bilingual docs pairs`);
}
