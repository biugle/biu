// Browser smoke test for built artifacts. Serve each Demo on its own configured
// origin inside Playwright. Never contact a live site or a production API.
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const apps = fileURLToPath(new URL("../examples/dev-demo/apps/", import.meta.url));
const sites = {
  "main-a": "https://biu-a.biugle.cn",
  "main-b": "https://biu-b.biugle.cn",
  "child-app": "https://biu-s.biugle.cn",
  "vue-child": "https://biu-vue.biugle.cn",
  "html-child": "https://biu-html.biugle.cn",
  "layout-custom": "https://biu-custom.biugle.cn",
};
const files = new Map();
for (const [app, origin] of Object.entries(sites)) {
  const dist = join(apps, app, "dist");
  const paths = await readdir(dist, { recursive: true, withFileTypes: true });
  for (const item of paths) {
    if (!item.isFile()) continue;
    const file = join(item.parentPath, item.name);
    files.set(origin + file.slice(dist.length).split(sep).join("/"), file);
  }
}

const errors = [];
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ locale: "zh-CN", serviceWorkers: "block" });
  context.setDefaultTimeout(10000);
  await context.route("**/*", async (route) => {
    const { origin, pathname } = new URL(route.request().url());
    const file =
      files.get(origin + pathname) ?? (!pathname.includes(".") ? files.get(origin + "/index.html") : undefined);
    if (file) return route.fulfill({ path: file });
    errors.push(`Unexpected request: ${origin}${pathname}`);
    return route.abort();
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  async function open(app, path, text) {
    console.log(`[biu] Chromium: ${app}${path}`);
    await page.goto(sites[app] + path);
    await page.getByText(text, { exact: true }).first().waitFor();
  }

  await open("child-app", "/", "Child APP");
  await open("vue-child", "/", "Vue Child APP");
  await open("html-child", "/", "HTML Child APP");
  await open("layout-custom", "/", "自定义 React 模式");
  await open("main-b", "/SystemConfig/BasicSettings/Overview", "B 门户概览");

  await open("main-a", "/TableCapabilities/StandardTablePageShowcase", "共 110 条记录");
  await page.getByPlaceholder("输入关键词", { exact: true }).first().fill("北岸片区");
  await page.getByText("共 19 条记录", { exact: true }).first().waitFor();
  await page.getByRole("button", { name: "重置", exact: true }).first().click();
  await page.getByText("共 110 条记录", { exact: true }).first().waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() =>
    Array.from(globalThis.document.querySelectorAll("th")).some(
      (cell) => cell.textContent.trim() === "操作" && Math.round(cell.getBoundingClientRect().width) === 60,
    ),
  );
  await page.locator("[data-biu-page-filter-actions]").getByRole("button", { name: "更多", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(
    await page.evaluate(() => globalThis.document.documentElement.scrollWidth),
    390,
    "Table escapes mobile viewport",
  );
  await page.setViewportSize({ width: 1280, height: 900 });

  await open("main-a", "/TableCapabilities/TableShowcase", "useQueryTable 查询示例");
  const query = page.locator(".biu-capability-card").filter({
    has: page.getByRole("heading", { name: "useQueryTable 查询示例" }),
  });
  const queryPage = (current) => query.getByText(`当前 ${current} 页，共 17 条`, { exact: true });
  await queryPage(1).waitFor();
  await query.getByRole("button", { name: "页 2", exact: true }).click();
  await queryPage(2).waitFor();
  const sort = query.getByRole("button", { name: "名称", exact: true });
  await sort.click();
  await queryPage(1).waitFor();
  await query.locator('th[aria-sort="ascending"]').waitFor();
  await sort.click();
  await query.locator("tbody tr").first().getByText("Query Row 17", { exact: true }).waitFor();
  await query.locator('th[aria-sort="descending"]').waitFor();

  await open("main-a", "/FormCapabilities/FormShowcase", "独立列表与批量删除");
  const remove = page.getByRole("button", { name: "批量删除前两人" });
  await remove.click();
  await page.getByText("共 2 人", { exact: true }).waitFor();
  await remove.click();
  await page.getByRole("button", { name: "模拟字段错误" }).click();
  await page.getByText("请检查成员信息", { exact: true }).waitFor();
  await page.getByRole("button", { name: "清除字段错误" }).click();
  await page.getByText("共 2 人", { exact: true }).waitFor();

  await open("main-a", "/PlatformCapabilities/OverlayShowcase", "模拟异步确认");
  for (const name of ["非受控 Dialog", "非受控 Drawer"]) {
    await page.getByRole("button", { name, exact: true }).click();
    const panel = page.getByRole("dialog");
    await panel.getByRole("button", { name: "确定", exact: true }).click();
    await panel.waitFor({ state: "hidden" });
  }

  await page.goto(sites["main-a"] + "/SystemConfig/VueKeepAliveDemo");
  const child = page.frameLocator("iframe").first();
  await child.getByRole("button", { name: "Vue 计数：0" }).click();
  await child.getByRole("button", { name: "Vue 计数：1" }).waitFor();
  const tab = (name) => page.locator(".biu-tab-main").filter({ hasText: name });
  await tab("首页").click();
  await page.getByRole("heading", { name: "main-a Portal" }).waitFor();
  await tab("系统预览").click();
  await child.getByRole("button", { name: "Vue 计数：1" }).waitFor();
  await page.getByRole("button", { name: "语言", exact: true }).click();
  await page.getByText("English", { exact: true }).click();
  await child.getByRole("button", { name: "Vue count: 1" }).waitFor();
  assert.deepEqual(errors, []);
  console.log("[biu] Chromium passed: six sites, mobile layout, queries, forms, overlays, tabs and iframe locale.");
} finally {
  await browser.close();
}
