# Watermark

`@biugle/watermark` creates a repeating non-interactive watermark with native DOM and SVG for React, Vue, HTML and iframe applications. It has no framework dependency.

```ts
import { createWatermark } from "@biugle/watermark";

const watermark = createWatermark(document.querySelector<HTMLElement>("#workspace")!, {
  text: ["Biu", "Demo only"],
  opacity: 0.14,
  rotate: -22,
  gap: [120, 90],
});

watermark.update({ text: "Updated", observeTamper: true, refreshThrottleMs: 500 });
watermark.refresh();
watermark.destroy();
```

Configure `color`, `opacity`, `fontSize`, `fontFamily`, `rotate`, `gap`, `offset`, `zIndex` and `className`. The helper creates the layer in the target's document with `pointer-events: none` and `aria-hidden="true"`. The first layer changes a statically positioned container to relative positioning. Removing the last layer restores the original inline position unless the host has changed it.

Standalone `createWatermark` defaults to `text="Biu"`, `color="#64748b"`, `opacity=0.16`, `fontSize=14`, `fontFamily="Arial, sans-serif"`, `rotate=-22`, `gap=[100,80]`, `offset=[0,0]` and `zIndex=10`. Opacity is clamped to 0 through 1 and the minimum font size is 8px.

## Automatic restoration and disposal

`observeTamper` defaults to false. When enabled in a browser with `MutationObserver`, the helper observes only the target's direct children and the layer's managed attributes. It reattaches a removed layer and restores its class, managed styles, `aria-hidden` and `data-biu-component`. Style changes in application descendants do not trigger a redraw.

Call `update()` to toggle observation or change `refreshThrottleMs` at runtime. The default is 500ms with a 100ms minimum. `refresh()` redraws immediately. Disabling observation or calling `destroy()` cancels pending restoration. Once destroyed, further calls to `update()`, `refresh()` or `destroy()` leave the layer detached.

## Preset integration

Official `@biugle/biu-preset` consumes the same helper through `BiuLayoutOptions.watermark`:

```ts
layout: {
  preset: "sidebar",
  watermark: {
    enabled: true,
    text: ["Biu", "Internal system"],
    opacity: 0.12,
  },
}
```

When `text` is omitted, the official layout uses `brandLabel`/the application name. `enabled: false` removes only the watermark layer and does not change the layout skeleton. The Demo **Watermark** page lets you edit text, color, opacity and rotation live.
