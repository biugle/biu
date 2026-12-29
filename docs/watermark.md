# Watermark 能力

`@biugle/watermark` 使用原生 DOM 和 SVG 生成可重复的非交互水印，适用于 React、Vue、HTML 和 iframe。它不依赖任何前端框架。

```ts
import { createWatermark } from "@biugle/watermark";

const watermark = createWatermark(document.querySelector<HTMLElement>("#workspace")!, {
  text: ["Biu", "仅供演示"],
  opacity: 0.14,
  rotate: -22,
  gap: [120, 90],
});

watermark.update({ text: "已更新", observeTamper: true, refreshThrottleMs: 500 });
watermark.refresh();
watermark.destroy();
```

可配置 `color`、`opacity`、`fontSize`、`fontFamily`、`rotate`、`gap`、`offset`、`zIndex` 和 `className`。水印使用目标所属文档创建，设有 `pointer-events: none` 和 `aria-hidden="true"`。容器为静态定位时，首层水印会将其改为相对定位。最后一层销毁时恢复原来的内联定位，并保留宿主后来设置的其他定位。

独立 `createWatermark` 默认使用 `text="Biu"`、`color="#64748b"`、`opacity=0.16`、`fontSize=14`、`fontFamily="Arial, sans-serif"`、`rotate=-22`、`gap=[100,80]`、`offset=[0,0]` 和 `zIndex=10`。透明度限制在 0 到 1，字号至少为 8px。

## 自动恢复与销毁

`observeTamper` 默认关闭。启用后，在支持 `MutationObserver` 的环境中，组件只观察目标的直接子节点和水印层自身的受管属性。水印被移走时会重新挂载。刷新会恢复类名、受管样式、`aria-hidden` 和 `data-biu-component`。业务子树的样式变动不会触发重绘。

使用 `update()` 可在运行时调整观察开关和 `refreshThrottleMs`，默认间隔 500ms，至少 100ms。`refresh()` 会立即重绘。关闭观察或调用 `destroy()` 会取消尚未执行的恢复任务。销毁后调用 `update()`、`refresh()` 或再次销毁都不会重新挂载图层。

## 基座接入

官方 `@biugle/biu-preset` 通过 `BiuLayoutOptions.watermark` 使用同一个实现：

```ts
layout: {
  preset: "sidebar",
  watermark: {
    enabled: true,
    text: ["Biu", "内部系统"],
    opacity: 0.12,
  },
}
```

省略 `text` 时默认使用 `brandLabel`/应用名，`enabled: false` 仅移除水印，不改变布局骨架。Demo 的 **Watermark 能力展示** 页面可以实时修改文案、颜色、透明度和旋转角度。
