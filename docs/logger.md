# Logger 能力

`@biugle/logger` 是不限制前端框架的原生 JavaScript 日志包，支持 React、Vue、HTML、iframe 和 SSR/Node 场景。它不依赖 React、Runtime、Watermark 或 UI；水印刷新通过回调连接，避免循环依赖。

## 安装与日志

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

`default`、`primary`、`success`、`warning`、`error` 会输出稳定的 `[prefix][type]` 前缀，并在支持 `%c` 的浏览器控制台中使用颜色；多参数仍按原生 console 参数传递。

## Console guard、检测与水印联动

```ts
const logger = createLogger({
  disableConsole: ["table"],
  detectConsoleOpen: true,
  onConsoleOpen: (event) => console.info("console signal", event.confidence),
  onWatermarkRefresh: () => watermark.refresh(),
  refreshThrottleMs: 1200,
});
```

`disableConsole`、DevTools 探测和 `debugger` 默认关闭。浏览器没有标准的控制台打开事件，探测回调仅提供 `method`、`confidence` 和 `detectedAt` 供参考。探测会调用 `console.debug`，缺少该方法时改用 `console.log`。如需探测，请保留对应的输出方法。

- 多个 Logger 实例限制同一控制台的同一方法时，最后一个实例解除限制后才恢复原方法。只读方法会跳过，宿主后来设置的替代方法会保留。
- `restoreConsole()` 仅解除当前实例的控制台限制。`stop()` 还会停止探测与定时任务，之后可用 `start()` 重启。旧探针在停止或重启后失效。`destroy()` 永久释放该实例，可重复调用。
- `debuggerMode` 支持 `off`、`on-open` 和 `interval`，默认 `off`。探测和定时调试的间隔由 `debuggerInterval` 控制，默认 2500ms，至少 1000ms。

`refreshThrottleMs` 限制检测回调和 `onWatermarkRefresh` 的触发频率，默认 1200ms，至少 250ms。调用方可将回调连接到任意水印实现。

## Demo

**Logger 能力展示** 页面提供彩色日志、生命周期控制、探测与水印联动代码和 API 表。默认只输出示例日志，探测与控制台限制需要显式启用。
