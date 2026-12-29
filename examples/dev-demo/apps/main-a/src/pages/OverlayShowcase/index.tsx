import { useState } from "react";
import { Button, Checkbox, Dialog, Drawer, Popconfirm, Popover, Result } from "@biugle/react-components";
import { useBiuI18n } from "@biugle/biu-runtime";
import { proOverlayApiRows } from "../ComponentUIShowcase/api/overlays.js";
import {
  CapabilityActions,
  CapabilityApiTable,
  CapabilityCard,
  CapabilityGrid,
  CapabilityPage,
} from "../CapabilityPage/index.js";

export default function OverlayShowcase() {
  const { $t } = useBiuI18n();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPlacement, setDrawerPlacement] = useState<"left" | "right" | "top" | "bottom">("right");
  const [result, setResult] = useState($t("等待交互"));
  const [delayConfirmation, setDelayConfirmation] = useState(false);
  const [dialogKey, setDialogKey] = useState(0);
  const [drawerKey, setDrawerKey] = useState(0);
  const onOk = delayConfirmation ? () => new Promise<void>((resolve) => window.setTimeout(resolve, 2000)) : undefined;
  return (
    <CapabilityPage
      title={$t("Drawer / Dialog 展示")}
      description={$t("基座页面中的弹层统一使用 Components，不再维护 Demo 自己的 Modal/Drawer 实现。")}
    >
      <CapabilityGrid>
        <CapabilityCard title="Dialog / Drawer">
          <CapabilityActions>
            <Checkbox
              checked={delayConfirmation}
              onChange={(event) => setDelayConfirmation(event.target.checked)}
              label={$t("模拟异步确认")}
            />
          </CapabilityActions>
          {delayConfirmation && (
            <p>{$t("点击确定后，在 2 秒内取消并重新打开同一面板。上次请求完成时，新面板会保持打开。")}</p>
          )}
          <CapabilityActions>
            <Button onClick={() => setDialogOpen(true)}>{$t("打开 Dialog")}</Button>
            <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
              {$t("打开 Drawer")}（{drawerPlacement}）
            </Button>
          </CapabilityActions>
          <CapabilityActions>
            {(["left", "right", "top", "bottom"] as const).map((placement) => (
              <Button
                key={placement}
                size="small"
                variant={drawerPlacement === placement ? "primary" : "ghost"}
                onClick={() => setDrawerPlacement(placement)}
              >
                {placement}
              </Button>
            ))}
          </CapabilityActions>
          <Dialog
            open={dialogOpen}
            title={$t("Pro Dialog")}
            description={$t("支持受控状态与关闭原因")}
            onOk={onOk}
            onOpenChange={setDialogOpen}
          >
            <p>{$t("确认按钮的 loading、ESC 和 overlay close 都属于组件能力。")}</p>
          </Dialog>
          <Drawer
            open={drawerOpen}
            title={$t("Pro Drawer")}
            placement={drawerPlacement}
            onOk={onOk}
            onOpenChange={setDrawerOpen}
          >
            <p>{$t("抽屉内容由调用方传入，样式与布局由组件包统一维护。")}</p>
          </Drawer>
          <CapabilityActions>
            <Button size="small" variant="outlined" onClick={() => setDialogKey((key) => key + 1)}>
              {$t("非受控 Dialog")}
            </Button>
            <Button size="small" variant="outlined" onClick={() => setDrawerKey((key) => key + 1)}>
              {$t("非受控 Drawer")}
            </Button>
          </CapabilityActions>
          {dialogKey > 0 && (
            <Dialog key={`dialog-${dialogKey}`} defaultOpen title={$t("非受控 Dialog")} onOk={onOk}>
              <p>{$t("仅设置 defaultOpen，点击取消或确定即可关闭。")}</p>
            </Dialog>
          )}
          {drawerKey > 0 && (
            <Drawer
              key={`drawer-${drawerKey}`}
              defaultOpen
              title={$t("非受控 Drawer")}
              placement={drawerPlacement}
              onOk={onOk}
            >
              <p>{$t("仅设置 defaultOpen，点击取消或确定即可关闭。")}</p>
            </Drawer>
          )}
          <CapabilityApiTable rows={proOverlayApiRows} />
        </CapabilityCard>
        <CapabilityCard title={$t("Popover / Popconfirm")}>
          <CapabilityActions>
            <Popover content={<p>{$t("气泡内容")}</p>}>
              <Button variant="secondary">{$t("打开 Popover")}</Button>
            </Popover>
            <Popconfirm
              title={$t("确认执行这个操作？")}
              onConfirm={() => setResult($t("已确认"))}
              onCancel={() => setResult($t("已取消"))}
            >
              <Button variant="secondary">{$t("打开 Popconfirm")}</Button>
            </Popconfirm>
          </CapabilityActions>
          <Result status="info" title={result} />
        </CapabilityCard>
      </CapabilityGrid>
    </CapabilityPage>
  );
}
