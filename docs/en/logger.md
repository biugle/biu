# Logger

`@biugle/logger` is a framework-neutral native JavaScript logging package for React, Vue, HTML, iframe and SSR/Node applications. It does not depend on React, Runtime, Watermark or UI. Watermark refresh is connected through callbacks to avoid a dependency cycle.

## Install and log

```bash
pnpm add @biugle/logger
```

```ts
import { createLogger } from "@biugle/logger";

const logger = createLogger({ prefix: "Orders" });
logger.success("loaded", { count: 10 });
logger.warning("using mock data");
logger.error("request failed", error);
logger.destroy();
```

`default`, `primary`, `success`, `warning` and `error` use a stable `[prefix][type]` prefix and browser colors when `%c` is supported. Multiple arguments remain native console arguments.

## Console guard, detection and watermark

```ts
const logger = createLogger({
  disableConsole: ["table"],
  detectConsoleOpen: true,
  onConsoleOpen: (event) => console.info("console signal", event.confidence),
  onWatermarkRefresh: () => watermark.refresh(),
  refreshThrottleMs: 1200,
});
```

Console guards, DevTools detection and debugger pauses are opt-in. Browsers expose no standard event for opening DevTools. Detection reports a best-effort signal with `method`, `confidence` and `detectedAt`. Leave `console.debug` available for probes, or `console.log` if the console has no debug method.

- When several logger instances guard the same method on one console, the last guard to release it restores the original. The logger skips read-only methods and preserves replacements installed later by the host.
- `restoreConsole()` releases only this instance's guards. `stop()` also stops detection and timers. `start()` restarts the instance. Expanding a stale probe after stopping or restarting cannot trigger callbacks. `destroy()` permanently releases the instance and is safe to call repeatedly.
- `debuggerMode` supports `off`, `on-open` and `interval`, defaulting to `off`. `debuggerInterval` controls probe and interval timers, defaulting to 2500ms with a 1000ms minimum.

`refreshThrottleMs` limits detection callbacks and `onWatermarkRefresh` to one event per interval. The default is 1200ms with a minimum of 250ms. Applications can connect the callback to any watermark implementation.

## Demo

The **Logger showcase** includes colored logs, lifecycle controls, sample code for detection and watermark refresh, and an API table. It logs sample messages by default. Detection and console guards require explicit configuration.
