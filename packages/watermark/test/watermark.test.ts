import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createWatermark } from "../src/index.js";

function createTarget(t: TestContext) {
  const dom = new JSDOM("<!doctype html><section></section>");
  t.after(() => dom.window.close());
  return dom.window.document.querySelector("section")!;
}

test("watermark uses the target document and cleans up its layer", (t) => {
  const target = createTarget(t);
  const handle = createWatermark(target, {
    text: ["内部系统", "仅供演示"],
    opacity: 2,
    className: "custom-watermark",
    observeTamper: true,
  });
  const node = target.querySelector<HTMLElement>("[data-biu-component=watermark]");
  assert.ok(node);
  assert.equal(node.className, "biu-watermark custom-watermark");
  assert.equal(node.getAttribute("aria-hidden"), "true");
  assert.equal(target.style.position, "relative");
  assert.equal(node.style.backgroundRepeat, "repeat");
  assert.equal(node.style.pointerEvents, "none");

  handle.update({ text: "更新水印", opacity: -1 });
  assert.equal(node.style.backgroundRepeat, "repeat");
  handle.refresh();

  handle.destroy();
  assert.equal(target.querySelector("[data-biu-component=watermark]"), null);
  assert.equal(target.style.position, "");
});

test("only the last watermark restores positioning and leaves later host changes intact", (t) => {
  const target = createTarget(t);
  target.style.position = "static";
  const first = createWatermark(target);
  const second = createWatermark(target);
  first.destroy();
  assert.equal(target.style.position, "relative");
  second.destroy();
  assert.equal(target.style.position, "static");

  target.style.position = "";
  const mounted = createWatermark(target);
  target.style.position = "absolute";
  mounted.destroy();
  assert.equal(target.style.position, "absolute");
});

test("watermark restores a removed layer and its managed attributes", async (t) => {
  const target = createTarget(t);
  const handle = createWatermark(target, { text: "恢复测试", observeTamper: true, refreshThrottleMs: 0 });
  t.after(handle.destroy);
  const node = target.querySelector<HTMLElement>("[data-biu-component=watermark]");
  assert.ok(node);
  node.remove();
  // The refresh interval has a 100 ms floor. Let the observer run first.
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 160));
  assert.equal(target.querySelector("[data-biu-component=watermark]"), node);
  handle.update({ className: "custom", zIndex: 7 });
  node.removeAttribute("aria-hidden");
  node.removeAttribute("data-biu-component");
  node.className = "changed";
  node.style.zIndex = "2";
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 160));
  assert.equal(node.getAttribute("aria-hidden"), "true");
  assert.equal(node.dataset.biuComponent, "watermark");
  assert.equal(node.className, "biu-watermark custom");
  assert.equal(node.style.zIndex, "7");
});

test("disabling observation and destroying the layer cancel pending refreshes", async (t) => {
  const target = createTarget(t);
  const handle = createWatermark(target, { observeTamper: true, refreshThrottleMs: 0 });
  const node = target.querySelector<HTMLElement>("[data-biu-component=watermark]");
  assert.ok(node);
  node.remove();
  await Promise.resolve();
  handle.update({ observeTamper: false });
  node.remove();
  await new Promise((resolve) => setTimeout(resolve, 160));
  assert.equal(node.isConnected, false);
  handle.update({ observeTamper: true });
  assert.equal(node.isConnected, true);
  node.remove();
  await Promise.resolve();
  handle.destroy();
  handle.update({ text: "ignored" });
  await new Promise((resolve) => setTimeout(resolve, 160));
  assert.equal(node.isConnected, false);
});
