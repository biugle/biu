import { useEffect, useRef, useState } from "react";
import { useBiuI18n } from "@biugle/biu-runtime";
import { createWatermark, type WatermarkHandle, type WatermarkOptions } from "@biugle/watermark";
import { Button, InputNumber, Stack, TextField, Tag } from "@biugle/react-components";
import {
  CapabilityActions,
  CapabilityApiTable,
  CapabilityCard,
  CapabilityGrid,
  CapabilityPage,
} from "../CapabilityPage/index.js";

export default function WatermarkShowcase() {
  const { $t } = useBiuI18n();
  const stageRef = useRef<HTMLDivElement>(null);
  const watermark = useRef<WatermarkHandle | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [text, setText] = useState("Biu 内部系统");
  const [color, setColor] = useState("#64748b");
  const [opacity, setOpacity] = useState(0.14);
  const [rotate, setRotate] = useState(-22);

  useEffect(() => {
    if (!stageRef.current || !enabled) {
      watermark.current?.destroy();
      watermark.current = null;
      return;
    }
    const options: WatermarkOptions = {
      text: [text === "Biu 内部系统" ? $t(text) : text, $t("仅供演示")],
      color,
      opacity,
      rotate,
      gap: [120, 88],
    };
    if (watermark.current) watermark.current.update(options);
    else watermark.current = createWatermark(stageRef.current, options);
  }, [$t, color, enabled, opacity, rotate, text]);
  useEffect(
    () => () => {
      watermark.current?.destroy();
      watermark.current = null;
    },
    [],
  );

  return (
    <CapabilityPage
      title="Watermark 能力展示"
      description="@biugle/watermark 是框架无关的 DOM 水印包；官方 Layout 通过 layout.watermark 复用同一实现。"
      actions={<Tag color={enabled ? "success" : "warning"}>{enabled ? "已启用" : "已关闭"}</Tag>}
    >
      <CapabilityGrid>
        <CapabilityCard title="实时预览" description="水印不拦截点击，支持多行文案、颜色、透明度和旋转角度。">
          <div ref={stageRef} className="biu-capability-watermark-stage">
            <strong>可交互内容区域</strong>
            <p>这里模拟业务页面内容。关闭水印后，布局和内容本身不发生变化。</p>
            <Button type="secondary" size="small" onClick={() => setEnabled((current) => !current)}>
              {enabled ? "关闭水印" : "开启水印"}
            </Button>
          </div>
        </CapabilityCard>

        <CapabilityCard title="水印参数">
          <Stack align={"center"} gap={10} wrap="wrap">
            <TextField value={text} onChange={(event) => setText(event.target.value)} addonBefore="文案" />
            <label>
              颜色
              <TextField
                type="color"
                className="biu-watermark-color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                aria-label="水印颜色"
              />
            </label>
            <label>
              透明度
              <InputNumber
                className="biu-watermark-number"
                min={0.04}
                max={0.4}
                step={0.01}
                decimal={2}
                value={opacity}
                onChange={(value) => setOpacity(Number(value ?? 0.14))}
                aria-label="水印透明度"
              />
            </label>
            <label>
              旋转
              <InputNumber
                className="biu-watermark-number"
                min={-45}
                max={45}
                step={1}
                decimal={0}
                value={rotate}
                onChange={(value) => setRotate(Number(value ?? -22))}
                aria-label="水印旋转角度"
              />
              <span>°</span>
            </label>
          </Stack>
          <CapabilityActions>
            <Button
              size="small"
              variant="outlined"
              onClick={() => {
                setText("Biu 内部系统");
                setColor("#64748b");
                setOpacity(0.14);
                setRotate(-22);
              }}
            >
              恢复默认
            </Button>
          </CapabilityActions>
        </CapabilityCard>

        <CapabilityCard title="官方基座配置">
          <pre className="biu-capability-code">{`layout: {\n  preset: "sidebar",\n  watermark: {\n    enabled: true,\n    text: ["Biu", "内部系统"],\n    opacity: 0.12,\n    rotate: -20,\n  },\n}`}</pre>
          <ul className="biu-capability-list">
            <li>省略 text 时，官方 Layout 默认使用 brandLabel/appLabel。</li>
            <li>enabled: false 会移除水印层，不改变基座骨架。</li>
            <li>自定义 className、CSS variables 和 DOM target 可由业务继续扩展。</li>
            <li>update 可切换自动恢复。关闭观察或销毁水印会取消待执行的刷新。</li>
            <li>最后一层水印销毁时恢复原始定位，并保留宿主后来设置的定位。</li>
          </ul>
        </CapabilityCard>
      </CapabilityGrid>
      <CapabilityCard
        title="Watermark 属性与方法"
        description="水印通过原生 DOM/SVG 绘制，Preset 和业务页面都复用同一生命周期；Logger 只通过回调通知刷新。"
      >
        <CapabilityApiTable
          rows={[
            {
              component: "createWatermark",
              name: "target / text / color / opacity",
              type: "HTMLElement / string | string[] / string / number",
              defaultValue: "Biu / #64748b / 0.16",
              description: "在指定 DOM 容器创建重复 SVG 水印，支持多行文案、颜色和透明度。",
              demo: "实时预览",
            },
            {
              component: "WatermarkOptions",
              name: "fontSize / fontFamily / rotate / gap / offset",
              type: "number / string / number / [number, number]",
              defaultValue: "组件安全默认值",
              description: "控制字体、旋转、重复间距和偏移；可继续通过 className 与 CSS 变量扩展。",
              demo: "水印参数",
            },
            {
              component: "WatermarkOptions",
              name: "zIndex",
              type: "number | undefined",
              defaultValue: "10",
              options: "CSS z-index",
              description: "设置水印层的堆叠顺序。",
              demo: "handle.update({ zIndex: 12 })",
            },
            {
              component: "WatermarkOptions",
              name: "className",
              type: "string | undefined",
              defaultValue: "undefined",
              options: "任意字符串",
              description: "给水印层追加自定义类名。",
              demo: "handle.update({ className: 'internal' })",
            },
            {
              component: "WatermarkOptions",
              name: "observeTamper / refreshThrottleMs",
              type: "boolean / number",
              defaultValue: "false / 500",
              description: "可选观察水印层被移除或改写，并用节流刷新避免 Observer 回环和性能抖动。",
              demo: "handle.update({ observeTamper: true, refreshThrottleMs: 500 })",
            },
            {
              component: "WatermarkHandle",
              name: "update / refresh / destroy",
              type: "(options) / () / ()",
              defaultValue: "-",
              description: "运行时更新、主动刷新和销毁；destroy 会恢复容器原始定位样式。",
              demo: "开启/关闭水印",
            },
            {
              component: "BiuLoggerOptions",
              name: "onConsoleOpen / onWatermarkRefresh",
              type: "callback / callback",
              defaultValue: "undefined",
              description:
                "Logger 不依赖 Watermark；业务可在检测到 Console 后调用 handle.refresh()，且回调由 Logger 节流。",
              demo: "Logger 能力页代码",
            },
          ]}
        />
      </CapabilityCard>
    </CapabilityPage>
  );
}
