import test from "node:test";
import assert from "node:assert/strict";
import { createLogger } from "../src/index.js";

function mockConsole() {
  const calls: Array<{ method: string; args: unknown[] }> = [];
  const output = {} as Console & Record<string, (...args: unknown[]) => void>;
  for (const method of ["log", "info", "debug", "warn", "error", "table", "group", "groupEnd", "dir"]) {
    output[method] = (...args: unknown[]) => calls.push({ method, args });
  }
  return { output, calls };
}

test("logger formats typed messages and preserves multiple arguments", () => {
  const { output, calls } = mockConsole();
  const logger = createLogger({ console: output });
  const payload = { id: 1 };
  logger.success("loaded", payload);
  logger.warning("slow");
  logger.error("failed");
  assert.equal(calls.length, 3);
  assert.match(String(calls[0].args[0]), /\[Biu\]\[success\]/);
  assert.equal(calls[0].args.at(-1), payload);
  assert.equal(calls[1].method, "warn");
  assert.equal(calls[2].method, "error");
  logger.destroy();
});

test("console guard patches selected methods and restores them", () => {
  const { output, calls } = mockConsole();
  const original = output.warn;
  const logger = createLogger({ console: output, disableConsole: ["warn"] });
  output.warn("hidden");
  assert.equal(calls.length, 0);
  logger.restoreConsole();
  output.warn("visible");
  assert.equal(calls.length, 1);
  assert.equal(output.warn, original);
  logger.destroy();
});

test("overlapping guards keep shared methods muted until the last owner releases them", () => {
  const { output, calls } = mockConsole();
  const original = output.warn;
  const first = createLogger({ console: output, disableConsole: ["warn", "info"] });
  const second = createLogger({ console: output, disableConsole: ["warn"] });
  first.stop();
  output.info("visible");
  output.warn("still hidden");
  assert.deepEqual(
    calls.map(({ method }) => method),
    ["info"],
  );
  first.start();
  second.destroy();
  output.warn("still hidden");
  first.destroy();
  assert.equal(output.warn, original);
  assert.equal(calls.length, 1);
});

test("console guard skips read-only methods and preserves subsequent host changes", () => {
  const { output } = mockConsole();
  const info = output.info;
  Object.defineProperty(output, "info", { writable: false });
  const logger = createLogger({ console: output, disableConsole: ["warn", "info"] });
  const replacement = () => undefined;
  output.warn = replacement;
  logger.destroy();
  assert.equal(output.warn, replacement);
  assert.equal(output.info, info);
});

test("inspecting an old console probe after stop or destroy does not trigger callbacks", () => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
  const { output, calls } = mockConsole();
  let detections = 0;
  const logger = createLogger({ console: output, detectConsoleOpen: true, onConsoleOpen: () => detections++ });
  try {
    logger.stop();
    const first = calls[0].args[1] as Record<string, unknown>;
    assert.equal(first.__biu_console_probe__, "");
    logger.start();
    assert.equal(first.__biu_console_probe__, "");
    const next = calls[1].args[1] as Record<string, unknown>;
    logger.destroy();
    assert.equal(next.__biu_console_probe__, "");
    assert.equal(detections, 0);
  } finally {
    logger.destroy();
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});

test("watermark callback is isolated and logger destroy is idempotent", () => {
  const { output } = mockConsole();
  let calls = 0;
  const logger = createLogger({ console: output, onWatermarkRefresh: () => calls++ });
  logger.start();
  logger.destroy();
  logger.destroy();
  assert.equal(calls, 0);
});
