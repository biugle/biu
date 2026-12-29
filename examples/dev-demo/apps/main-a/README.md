# 双门户 Demo：main-a / main-b

[English README](README.en.md)

工作区包含六个独立构建和部署的 Demo。

- `main-a`：独立 Portal，默认 9001 起步，sidebar Layout，显式开启多标签页；
- `main-b`：独立 Portal，默认 9002 起步，topbar Layout；
- `child-app`：独立 React APP，默认 8001 起步，提供 PageA、PageB；
- `vue-child`：独立 Vue 3 APP，默认 8002 起步，提供 VuePage。
- `html-child` 为原生 HTML APP，默认端口 8003。
- `layout-custom` 为自定义 React APP，默认端口 8007。

启动方式：

```bash
pnpm start --filter main-a -- --apps ../child-app,../vue-child
pnpm start --filter main-b
pnpm start --filter html-child
pnpm start --filter layout-custom
```

根首页固定为 `src/pages/index.tsx`；Portal 业务页面位于 `src/pages/<Code>`，`src/pages/_*` 仅用于内部页面，不会被 CLI 自动解析。打开启动日志中的 Portal 地址，点击菜单即可看到 Portal 通过当前环境文件中的 `remoteApps.APP_URL` 加载 React 和 Vue 3 子应用。APP 也可以直接打开各自启动日志中的根地址独立开发。

Portal 不把 APP 页面打包进自己的产物；每个项目都输出自己的 `dist/index.html`，上线时分别绑定独立域名。

## 组件能力验收入口

main-a 的能力 Demo 使用真实公开包入口，不复制一套页面组件实现。重点页面如下：

- `/ComponentCapabilities/ComponentUIShowcase`：组件交互、Overlay、Notification、Upload、Anchor、Slider 和 API 表；
- `/FormCapabilities/FormShowcase`：标准 Form、默认尺寸、校验、输入归一化与实际提交值；
- `/TableCapabilities/TableShowcase`：Table/ProTable/EditableTable、查询、列设置、斑马色和尺寸调整 API；
- `/TableCapabilities/StandardTableTabsShowcase`、`/TableCapabilities/StandardTablePageShowcase`：标准 PageBox、Filter、Toolbar、Table、Footer 和分页布局；
- `/TableCapabilities/EditableTablePageShowcase`：双击编辑、失焦保存、取消/清空/保存操作和分页；
- `/TableCapabilities/TableResizeShowcase`：列宽边界、行高、弹性列、无弹性列和横向滚动。

页面级查询参数、Zustand store、`api.ts` 和脱敏 `mock.ts` 分离维护；多 Tab 页的根 store 只保存公共 Tab 状态，各 `TabPages/<TabCode>/` 目录拥有自己的页面实现。语言切换、表格筛选和 Drawer 内控件应在这些入口逐项回归。

## 交互回归

- 在 `/PlatformCapabilities/OverlayShowcase` 打开非受控弹层。启用异步确认后，点击确定并在两秒内关闭、重新打开，检查旧结果是否影响新面板。
- 在 Form 页连续两次批量删除前两人，检查第二次是否保持两人。模拟并清除嵌套错误。
- 在 Table 页的查询示例翻到第 2 页，再按名称排序或筛选分类，检查是否只请求第 1 页。
- 在 `/SystemConfig/VueKeepAliveDemo` 点击计数按钮，切换到首页后再返回并切换语言。iframe 中应保留计数并更新文案。

根目录执行 `pnpm verify:browser` 验证已构建的站点，首次运行见[开发与验收](../../../../docs/development.md)。
