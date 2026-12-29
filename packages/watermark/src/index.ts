export interface WatermarkOptions {
  text?: string | string[];
  color?: string;
  opacity?: number;
  fontSize?: number;
  fontFamily?: string;
  rotate?: number;
  gap?: [number, number];
  offset?: [number, number];
  zIndex?: number;
  className?: string;
  observeTamper?: boolean;
  refreshThrottleMs?: number;
}

export interface WatermarkHandle {
  update: (next: Partial<WatermarkOptions>) => void;
  refresh: () => void;
  destroy: () => void;
}

function escapeXml(value: string) {
  return value.replace(
    /[<>&'"]/g,
    (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[character] ?? character,
  );
}

function createDataUri(options: WatermarkOptions) {
  const lines = Array.isArray(options.text) ? options.text : [options.text ?? "Biu"];
  const fontSize = Math.max(8, options.fontSize ?? 14);
  const gap = options.gap ?? [100, 80];
  const width = Math.max(220, Math.round(fontSize * 10 + gap[0]));
  const height = Math.max(120, Math.round(fontSize * Math.max(2, lines.length) + gap[1]));
  const opacity = Math.min(1, Math.max(0, options.opacity ?? 0.16));
  const text = lines
    .map(
      (line, index) =>
        `<text x="${gap[0] / 2}" y="${fontSize * (index + 1) + gap[1] / 2}" fill="${escapeXml(options.color ?? "#64748b")}" fill-opacity="${opacity}" font-family="${escapeXml(options.fontFamily ?? "Arial, sans-serif")}" font-size="${fontSize}">${escapeXml(line)}</text>`,
    )
    .join("");
  const rotate = options.rotate ?? -22;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><g transform="rotate(${rotate} ${width / 2} ${height / 2})">${text}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const managedPositions = new WeakMap<HTMLElement, { value: string; priority: string; owners: number }>();

export function createWatermark(target: HTMLElement, initial: WatermarkOptions = {}): WatermarkHandle {
  let options = { ...initial };
  const node = target.ownerDocument.createElement("div");
  const view = target.ownerDocument.defaultView;
  const Observer = view?.MutationObserver ?? globalThis.MutationObserver;
  let observer: MutationObserver | undefined;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;
  let position: ReturnType<typeof managedPositions.get>;

  const stopObserving = () => {
    observer?.disconnect();
    if (refreshTimer !== undefined) clearTimeout(refreshTimer);
    refreshTimer = undefined;
  };
  const scheduleRefresh = (records: MutationRecord[]) => {
    if (destroyed || refreshTimer !== undefined) return;
    if (node.parentNode === target && !records.some((record) => record.target === node)) return;
    refreshTimer = setTimeout(refresh, Math.max(100, options.refreshThrottleMs ?? 500));
  };
  function refresh() {
    if (destroyed) return;
    const background = createDataUri(options);
    // Observe only the owned layer and direct removal. Disconnect during writes
    // so CSS serialization differences cannot trigger a perpetual refresh.
    stopObserving();
    if (node.parentNode !== target) target.appendChild(node);
    node.className = ["biu-watermark", options.className].filter(Boolean).join(" ");
    node.setAttribute("aria-hidden", "true");
    node.dataset.biuComponent = "watermark";
    node.style.position = "absolute";
    node.style.inset = "0";
    node.style.zIndex = String(options.zIndex ?? 10);
    node.style.pointerEvents = "none";
    node.style.backgroundImage = background;
    node.style.backgroundRepeat = "repeat";
    const offset = options.offset ?? [0, 0];
    node.style.backgroundPosition = `${offset[0]}px ${offset[1]}px`;
    const isStatic = ((view ?? globalThis).getComputedStyle(target).position || "static") === "static";
    if (!position) {
      position = managedPositions.get(target);
      if (!position && isStatic) {
        position = { value: target.style.position, priority: target.style.getPropertyPriority("position"), owners: 0 };
        managedPositions.set(target, position);
      }
      if (position) position.owners++;
    }
    if (isStatic) target.style.position = "relative";
    if (options.observeTamper && Observer) {
      observer ??= new Observer(scheduleRefresh);
      observer.observe(target, { childList: true });
      observer.observe(node, {
        attributes: true,
        attributeFilter: ["style", "class", "aria-hidden", "data-biu-component"],
      });
    }
  }
  refresh();
  return {
    update(next) {
      if (destroyed) return;
      options = { ...options, ...next };
      refresh();
    },
    refresh,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopObserving();
      node.remove();
      if (position && --position.owners === 0) {
        managedPositions.delete(target);
        if (target.style.position === "relative")
          target.style.setProperty("position", position.value, position.priority);
      }
    },
  };
}

export function applyWatermark(target: HTMLElement, options?: WatermarkOptions) {
  return createWatermark(target, options);
}
