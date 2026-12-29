# biu 使用手册

## 创建项目

Node.js 22+，项目创建后可独立安装和运行：

```bash
biu create portal-a --type PORTAL
biu create child-app --type APP
# 交互式创建多个门户和子应用
biu init
cd portal-a
pnpm install
pnpm start
```

生成项目包含 `package.json`、README、TypeScript、ESLint、Prettier、Husky/lint-staged、`.gitignore`、环境文件、根目录 `local-routes/index.ts` 和 `src/pages`。不生成项目级 `src/i18n`、`src/shared`、`portal.ts` 或自动生成的 `.husky/_/`。

`biu init` 是面向首次使用者的一键向导：先选择默认模式（Portal 双栏、Portal 顶部导航、独立 APP 或 React Custom），再填写 Portal/APP 数量和名称；每个项目继续引导选择布局、认证开关、Tabs/面包屑。创建 APP 时还会询问生产构建是否保留布局壳；Portal 可选择本地 fallback 或远程菜单接口，以及是否生成 `src/portal-slots.tsx` 插槽示例。非交互场景使用 `biu create <name> --type ... --preset ...`，生成后再按项目 README 安装依赖。

## 工作区启动

```bash
pnpm start --filter main-a
pnpm start --filter main-b
pnpm start --filter child-app
pnpm start --filter vue-child
pnpm start --filter html-child
pnpm start --filter layout-custom
pnpm start --filter main-a -- --apps ../child-app,../vue-child
```

Portal 和 APP 是独立服务。`--apps` 只为本地联调启动 APP 服务并临时覆盖当前 Portal 的 `remoteApps.APP_URL`，不会把 APP 源码编译进 Portal。生产环境仍只读取 `config/<ENV>.ts`。Portal 默认从 `9001–9999` 递增，APP 默认从 `8001–8888` 递增，`dev.port` 或 `--port` 可覆盖。

Demo 地址：

| 项目            | 类型             | 默认地址                 |
| --------------- | ---------------- | ------------------------ |
| `main-a`        | Portal           | `http://localhost:9001/` |
| `main-b`        | Portal           | `http://localhost:9002/` |
| `child-app`     | React APP        | `http://localhost:8001/` |
| `vue-child`     | Vue 3 APP        | `http://localhost:8002/` |
| `html-child`    | HTML APP         | `http://localhost:8003/` |
| `layout-custom` | React Custom APP | `http://localhost:8007/` |

## 构建

```bash
pnpm build
pnpm build:demo:all
pnpm --filter main-a biu build --env dev
pnpm --filter main-a biu build --env test
BIU_ENV=pre pnpm --filter main-a biu build
```

公共配置在 `biu.config.ts`，差异在 `config/local.ts`、`dev.ts`、`test.ts`、`pre.ts`、`prod.ts`。环境优先级为 `--env` > `BIU_ENV` > 命令默认值。生产产物使用 `dist/index.html`、按 `pages/<Code>/` 的 chunk、`static/` 和 `manifest/`，Portal 与 APP 分别发布。

### APP 布局输出

APP 的 `layout.includeInDevelopment` 与 `layout.includeInBuild` 分别控制 `biu dev` 和 `biu build` 是否导入配置的 Preset/Custom 布局及其 CSS。例如，开发时用侧栏模拟门户，生产包输出纯业务区域：

```ts
layout: {
  preset: "sidebar",
  includeInDevelopment: true,
  includeInBuild: false,
}
```

新建标准 APP 模板默认开发包含、构建不包含；显式选择 `custom` 的 APP 默认保留用户自定义布局。`biu init` 可为每个 APP 选择构建是否保留布局。要在构建包中保留官方 Preset 布局，设 `includeInBuild: true`；设为 `false` 时也会在生产中省略 Custom 布局。旧项目缺少这两个字段时会继续按原来方式在开发和构建中都包含布局，便于平滑升级；Portal 始终输出其布局。关闭 APP 布局只移除生成入口中的 Preset/Custom 与 CSS 导入，Runtime 的页面路由、认证出口、上下文和错误边界仍然保留。APP 以 iframe 嵌入 Portal 时继续使用 Runtime 的嵌入态，不显示子应用自身布局。

## 目录与路由

```text
project/
├── biu.config.ts
├── local-routes/
│   ├── index.ts
│   ├── common.ts
│   └── business.ts
├── config/
└── src/pages/
    ├── index.tsx                 # 固定根首页（/）
    ├── _internal/                # 内置/内嵌页面目录，不自动解析
    ├── PageA/index.tsx
    └── PageB/index.tsx
```

`local-routes/index.ts` 是唯一发现入口，统一导出其他路由文件：

```ts
import common from "./common";
import business from "./business";
export default [...common, ...business];
```

页面 Code 在单个项目内唯一，后端虚拟层级不进入目录。Portal 自有页面与 APP 页面都放 `src/pages`；Portal 的 APP 路由只写 `appId` 和 `appPath`，APP_URL 在环境文件。公开菜单 Code、菜单路径各段和页面目录统一使用首字母大写驼峰命名，例如 `UserManagement`、`/SystemConfig/UserManagement`；新增菜单不使用 `-`、`_` 或全小写路径。`appId`、域名和 locale 是独立字段，不因这条菜单命名规则改名：

```ts
export default {
  remoteApps: {
    "child-app": {
      APP_URL: "http://localhost:8001",
      ALLOWED_ORIGINS: ["http://localhost:8001"],
      OVERLAY_MODE: "IFRAME",
    },
  },
};
```

每个 Portal 和 APP 都有固定的根路由 `/`。CLI 默认读取 `src/pages/index.*` 作为根首页（React 为 `index.tsx`，Vue 为 `index.vue`，HTML 为 `index.html`）；它不需要在 `local-routes` 中声明，也不受 Tabs 开关影响。启用 Tabs 时，根首页会作为始终保留、不可关闭的保底页签；关闭全部页签或关闭最后一个普通页签都会回到 `/`。`src/pages/_*` 目录属于登录、错误、内嵌等项目内部页面，CLI 不会自动解析，也不会生成普通菜单或页面 chunk；需要公开为业务菜单时，请使用不带 `_` 前缀的目录并在 `local-routes/index.ts` 中显式声明。

## 多语言与全局状态

```tsx
import { useBiuI18n } from "@biugle/biu-runtime";

const { $t } = useBiuI18n();
return <span>{$t("菜单")}</span>;
```

非 Hook 使用 `import { i18n } from "@biugle/biu-runtime"` 后调用 `i18n.$t("菜单")`。基座默认中文/英文，缺少英文时回退中文，仍缺失时显示 key。语言、主题、时区、方向、菜单交互状态由可独立复用的 `@biugle/biu-store` 管理；菜单树、完整 URL 和导航查询由 `@biugle/biu-router` 管理，Runtime 只是编排层。Portal 更新后会通过 Bridge 同步给 iframe APP。

业务项目如果只需要状态或菜单能力，可以直接使用：

```ts
import { useBiuMenuStore, useBiuTheme } from "@biugle/biu-store";
import { findMenuByPath, menuPath } from "@biugle/biu-router";
```

菜单是 locale 感知资源。切换语言时基座会重新请求菜单树，并向菜单接口传递 `locale`；配置 `localeUrl` 时还会加载并注册业务语言资源。业务页面需要主动刷新时可使用：

```tsx
const { setLocale, reloadLocale, reloadMenus } = useBiuContext();
setLocale("en-US");
reloadLocale();
reloadMenus();
```

`reloadLocale(locale?)` 和 `reloadMenus(locale?)` 由 Runtime 统一管理，门户可通过 `onLocaleChange` 接入业务缓存更新。语言资源接口推荐返回 `{ code: 0, data: { key, desc, translation } }`；资源失败不影响内置回退。

## 公共组件、表单、表格与 HTTP

Table 能力页的 EditableTable 案例下方紧接列宽与行高调整操作 Demo，演示受控尺寸、边界、弹性列与无弹性列、重置表格和回调；拖动完成后提交，不再支持 Esc 回滚；`TableResizeShowcase` 继续提供完整独立尺寸 API 案例。

UI 与业务能力按包边界独立使用：`@biugle/react-components` 根入口是 Pro 预设，`@biugle/react-components/ui` 是可组合 UI；`@biugle/react-form` 只提供一个根入口，同时包含 `Form`、`ProForm` 和表单布局能力；`@biugle/react-table` 提供 UI/Pro Table 和 `useQueryTable`；`@biugle/tanstack-query` 提供 framework-neutral Query core，React 能力从 `@biugle/tanstack-query/react` 导出；`@biugle/http` 是从 `ts-xhttp` 迁移并修复后的独立 Axios 客户端；`@biugle/render-code` 和 `@biugle/watermark` 分别提供原生二维码/条码和 DOM 水印。它们不依赖 Runtime、Preset、Router 或 Store，业务项目可按需安装。

三个 React 组件包的默认可见文案为中文，包内分别维护 `zh-CN.json` 与 `en-US.json`。通过 `locale="en-US"` 可切换内置英文，`localeText` 可逐项覆写；显式传入的按钮、空态、加载态、错误态和分页文案优先级最高。Table 对本地数据执行筛选、排序和分页裁切，对服务端分页结果保留服务端语义。Query 不拥有 UI 文案或请求客户端；它只约定 query keys、`AbortSignal`、错误/重试和 React hooks。Demo 的 Form/Table/Query 页面会把 Runtime 当前 locale 传入组件，语言切换后可直接回归这些默认文案。

组件样式按归属拆分：`@biugle/react-components/styles.css` 是兼容且完整的汇总入口，具体 UI 样式位于 `src/ui/<component>/styles.css`，Pro 布局样式位于 `src/pro/<component>/styles.css`，全局主题变量位于 `src/theme.default.css`，也可以单独从 `@biugle/react-components/theme.default.css` 引入。组件基础样式不放入 Demo 页面，也不在不同组件之间重复维护。

`@biugle/react-components/ui` 的主 catalog 覆盖控件、CheckboxGroup/RadioGroup、日期范围、Tooltip/Ellipsis、Dialog/Drawer、Popover/Popconfirm/Dropdown、Tree/Cascader/Transfer、Typography/Space/List/ColorPicker/ContextMenu/Timeline/Spin/Image/Notification/Affix/ResizeBox、布局容器、Collapsible/Steps 和文件上传/预览；`ConfigProvider` 是全局配置入口，统一提供 `locale`、`localeText`、`theme` 和 `direction`，`ComponentsProvider` 作为兼容别名保留。`SearchTextField`、Autocomplete、Skeleton 仅作为 deprecated 兼容导出，不属于本轮主 catalog 和 Demo 顺序。根入口额外提供 PageBox、PageFilter、`PageFilterItem`/`PageFilter.Item`、Result、Confirm 等 Pro 预设；PageBox 也支持 `header` 插槽承载整行 Tabs。Textarea 由组件内单一受限角落命中区同步调整外层 frame 和输入区，保留小型拖拽标识且禁用浏览器第二套原生句柄；RangeDatePicker 采用连续两次选择并自动规范起止顺序，RangeTimePicker 调整一侧时保留另一侧已有值或填入另一侧下拉当前显示的默认值。PageFilterItem 用于在筛选框内部显示浮动标签，控件仍由调用方传入；`moreFields` 会复用 Pro Drawer 展示完整筛选项，默认同时展示主筛选 children（可用 `includeVisibleFieldsInDrawer={false}` 关闭），并支持受控 `drawerOpen`、`drawerTitle`、`drawerWidth`、`drawerFooter` 和 Drawer classNames。组件能力统一使用一个 `/ComponentCapabilities/ComponentUIShowcase` 页面，按同一顺序展示组件效果、基础能力和 Pro 预设，并在每个区域紧跟自己的 API 属性/方法表；重复的全量索引表不再渲染，避免 Demo 初始化卡顿。Table 另提供三个独立标准业务页：`/TableCapabilities/StandardTableTabsShowcase` 展示多 Tab + 筛选/工具栏/表格/分页，`/TableCapabilities/StandardTablePageShowcase` 展示无 Tab 标准页，`/TableCapabilities/EditableTablePageShowcase` 展示 EditableTable 双击编辑、列宽和行高调整；示例数据均为页面目录内的脱敏 mock。旧 `/ComponentCapabilities/ComponentProShowcase` 仅作为兼容别名。Render Code 与 Watermark 在基础服务菜单提供独立能力展示。Chart、RichText、Editor、Preview Server 本轮明确不进入基础包。

### Demo 验收矩阵

| 页面                                           | 重点验收                                                                   |
| ---------------------------------------------- | -------------------------------------------------------------------------- |
| `/ComponentCapabilities/ComponentUIShowcase`   | UI/Pro 组件、Overlay、Notification、Upload、Anchor、Slider 和逐属性 API 表 |
| `/FormCapabilities/FormShowcase`               | 标准 Form、默认尺寸、校验、输入归一化和显示值/实际值                       |
| `/TableCapabilities/TableShowcase`             | Table、ProTable、EditableTable、查询、列设置、斑马色和调整尺寸             |
| `/TableCapabilities/StandardTableTabsShowcase` | 多 Tab、Filter、Toolbar、Table、Footer、分页和同步的更多筛选 Drawer        |
| `/TableCapabilities/StandardTablePageShowcase` | 无 Tab 标准页、110 条 mock 数据、默认 20 条分页和横向滚动                  |
| `/TableCapabilities/EditableTablePageShowcase` | 双击编辑、失焦保存、取消/清空/保存、分页和尺寸调整                         |
| `/TableCapabilities/TableResizeShowcase`       | 列宽边界、行高、弹性列、无弹性列和内容区滚动                               |

页面状态和查询参数使用 Zustand；`api.ts` 只保留接口入口，`mock.ts` 只保留脱敏数据，多 Tab 根 store 只管理公共 Tab 状态。README 只维护当前脱敏 Demo 页面截图；临时验收截图和构建产物不提交。

`@biugle/http` 的公开类型也属于文档契约：`XHttpOptions` 的每个配置字段、`RequestConfig` 的每个 XHttp 扩展字段、`Header`、`HttpResponse`、`AxiosRetryConfig`、`HandlerFunction`、`ErrorHandlerFunction`、`ResultFunction` 和 `XHttpMethod` 必须逐项写出完整 TypeScript 类型、默认值、可选值/参数、准确说明和可运行案例。详见 [HTTP 使用说明](./http.md) 与 HTTP 能力 Demo 的 API 表；不得只列出 `XHttpClass` 方法或用合并行替代字段说明。

```tsx
import { ConfigProvider } from "@biugle/react-components";

<ConfigProvider locale="zh-CN" localeText={{ 暂无数据: "暂无可用记录" }} theme="light" direction="ltr">
  <App />
</ConfigProvider>;
```

`@biugle/react-form` 另提供 `Form.Group`（以及 `FormGroup`/`Group` 别名）用于按业务区域组织表单。它支持 `title`、`description`、`columns`、`gap`、根 `className` 和 `classNames.root/header/title/description/body`，默认两列并在窄屏自动变为一列；`Form.Section` 与 `Form.Grid` 继续保留兼容。

```tsx
import { Button, Dialog, Tooltip } from "@biugle/react-components";
import { Form, FormItem, useForm } from "@biugle/react-form";
import { Table, useQueryTable } from "@biugle/react-table";
import { createBiuQueryKeys } from "@biugle/tanstack-query";
import { useBiuRequest } from "@biugle/tanstack-query/react";
import http from "@biugle/http";
import "@biugle/react-components/styles.css";
import "@biugle/react-form/styles.css";
import "@biugle/react-table/styles.css";

const form = useForm({ defaultValues: { keyword: "" } });
const table = useQueryTable({
  queryKey: ["users"],
  queryFn: ({ pagination, signal }) =>
    http.get("/users", { page: pagination.current, size: pagination.pageSize }, { signal }),
});
const userKeys = createBiuQueryKeys("users");
// React 页面从 @biugle/tanstack-query/react 使用 useBiuRequest/useBiuMutationRequest。
void userKeys;
void useBiuRequest;
```

表格查询函数支持 `AbortSignal`，并自动归一化 `{ items, total }`、`{ data, total }` 和旧版 `{ results, pagination.totalResult }`；请求客户端只负责 HTTP、取消、重试、上传和生命周期，不负责业务权限或 Mock。完整示例见 Demo 的“组件能力展示 / Form 能力展示 / Table 能力展示 / HTTP 能力展示”菜单。

## 菜单层级 URL 与导航

页面分享 URL 与 Runtime 的规范化菜单路径完全一致：优先使用后端提供的完整 `path`（必须以该菜单 `code` 结尾），没有完整 `path` 时使用菜单树的稳定 `code` 层级。不使用多语言标题，也不把同名菜单压缩成最后一级。新增本地菜单按首字母大写驼峰生成，例如：

```text
/SystemConfig/SystemBasic/PageA
/EnterpriseOperationsCenter/InternationalGovernance/LongAuditPage
```

同一门户中不同目录下的 `PageA`、`Dashboard` 会拥有不同 URL；权限、审计和监控应使用完整菜单 Key（例如 `SystemConfig/SystemBasic/PageA`）或同一个 `menuPath`。切换语言不会改变 URL。Portal 菜单节点的 `appPath` 仍然只是 iframe/远程 APP 内部路径，不会替代宿主菜单 URL。

菜单上的 `path` 仍可配置为 `/Login`、`/Register` 等固定业务路径，但只作为兼容别名；基座首次恢复或导航后会规范化到完整层级 URL。重复的旧 `path` 不会自动选择其中一个，必须使用完整 URL 或菜单 Key。

```tsx
const { navigate, navigateByKey, navigateByCode, resolveMenuPath } = useBiuContext();
navigateByKey("SystemConfig/SystemBasic/PageA");
// code 在当前菜单树中唯一时可用；重复 code 会返回 false，避免误跳
navigateByCode("PageA");
resolveMenuPath("PageA", "SystemConfig/SystemBasic/PageA");
```

独立 APP 的 CLI 合成根目录不进入 URL，因此其顶层页面仍为 `/PageA`；真实后端目录节点全部进入层级 URL。旧的“按最后一段 code 匹配”已移除，避免分享链接和权限判断落到错误目录。`menuPath()` 是 URL、菜单匹配、分享链接和监控事件共同使用的唯一规范化路径函数。

## 菜单接口

CLI 使用项目配置的 `locale` 和 `locales`，通过 `normalizeBiuLocale` 得到菜单、目录和权限请求的语言。未提供语言列表或列表为空时使用内置中英文。命令行 `--lang` 控制 CLI 文案。接口 URL 已有的其他查询参数会保留。

构建按完整目录链合并元数据。权限既可用 `permissionCode`，也可用完整 `menuKey`，例如 `North/PageA`。仅 `MENU` 节点匹配本地页面，同名目录不会单独选中页面。只配置权限接口时，`discoverProject().menus` 也返回过滤结果，`fallbackMenus` 保留原始本地树。

**升级注意**　配置了 `permissionCodesUrl` 后，普通发现遇到请求或数据格式错误会中止，即使 `menu.fallback: true` 也一样。部署前为 CLI 配置绝对 HTTP(S) 地址。仅在显式 `--all` 且未禁用 fallback 时，可在权限接口不可用的情况下排查全量页面。浏览器仍按实际权限加载导航，服务端负责业务授权。

CLI 构建阶段没有浏览器 Origin，远程菜单与权限接口必须在对应环境配置中使用绝对 HTTP(S) 地址。`biu init` 的 `/api/...` 是接入占位，选择 REMOTE 后须在构建前配置真实接口；浏览器 Runtime 可以使用相对地址。

三个接口统一包装为 `{ code: 0, message?: string, data }`：Portal Tree、Directory Tree、Permission Codes。支持后端 `RESOURCE_DIR`/`RESOURCE_MENU`，基座分别转为 `DIRECTORY`/`MENU`，同时保留后端标识到 `meta`。菜单加载期间只显示 Loading；权限接口失败按 fail-closed 处理，生产建议 `fallback: false`。

## Layout 与嵌套

除 Portal 常用的 `sidebar`、`topbar` 外，独立 APP 还可选择 `blank`、`dashboard`、`mobile`；完全自行定义外壳的 React 独立 APP 使用 `custom`。Custom 不渲染官方导航，但仍保留 Runtime Context、错误边界、认证出口和更新检查。

`layout.preset` 可选 `sidebar`、`topbar`、`blank`、`dashboard`、`mobile`；`tabs` 和 `breadcrumb` 独立配置。Sidebar 顶部边界按钮负责收起/展开，展开和收起为 60px 图标栏时都居中在侧栏与内容区交界处，收起时只显示展开图标；底部始终保留菜单配置入口，展开状态另外提供隐藏、收藏、最近使用和按配置启用的搜索。菜单配置中的“顶部展示搜索按钮”开启后，复用底部搜索弹窗组件，在通知按钮左侧显示搜索按钮，并移除底部重复按钮；“隐藏菜单栏”只关闭菜单栏，完全隐藏时恢复按钮距视口起始边缘 2px。收藏和最近使用由菜单 Store 管理，并按门户 Code 与环境隔离写入 `localStorage`，收藏上限 100 条、最近使用上限 10 条。开启 Tabs 后，页签顺序和当前页按同一 scope 写入 `sessionStorage`；语言、主题、时区和方向也只在当前会话内按 Portal/环境隔离。可选双栏模式，目录标题选项仅双栏模式有效。双栏模式的一级目录显示在左侧图标栏，一级目录下的目录和菜单可以同级，目录还可以继续嵌套；右侧顶部显示当前一级目录标题，右侧目录与菜单统一不显示图标，一级目录过多时可通过上下箭头滚动，标题超长自动省略并通过黑色气泡 Tooltip 查看完整内容。普通菜单展开时无图标，收起侧栏时显示统一的页面占位图标；目录图标来自配置或默认目录图标。Portal 可通过 `portalSlots.workbar` 和 `portalSlots.toolbar` 扩展或替换工具区。

Custom React 是第四种模式：`projectType: "APP"`、`framework: "react"`、`layout.preset: "custom"`。它不渲染官方导航，项目自行定义页面和外壳，但仍可使用 Runtime Context、错误边界、默认首页、认证出口、更新检测和跨应用事件总线。完整示例见 `examples/dev-demo/apps/layout-custom`。认证能力默认开启；需要完全关闭基座登录/注册入口时配置 `auth: { enabled: false }`，项目可以自行实现认证页面。

Header 的门户切换始终保留文本入口（窄屏也不改成孤立图标），不额外渲染下拉箭头；搜索/通知放在左侧，主题、语言、时区、方向和 Portal 插槽工具放在右侧，actions 与用户区相邻并按内容自适应，区域不设置最小宽度，只以 max-width 约束溢出滚动；单个图标按钮保留自身尺寸以避免图标裁切。工具区超出时显示左右滚动按钮，滚动按钮本身不展示 Tooltip；菜单、用户和面包屑仅在真实溢出时显示黑色气泡 Tooltip，基座 Tabs 为了在中英文切换和多级路径下保持可发现性始终保留完整链路 Tooltip，固定功能按钮则始终显示 Tooltip，并自动避开视口边缘。Topbar 的搜索/通知位于菜单前，Sidebar 与 Topbar 共用同一门户切换组件和内容自适应规则。

时区不再作为默认桌面工具栏固定项；门户需要展示时应通过 `portalSlots.toolbarActions` 传入，基座会在桌面工具栏和窄屏“更多操作”中复用它。Portal A/B Demo 的 `src/portal-slots.tsx` 都演示时区菜单和中间工作栏，工具栏有空间时完整展示，空间不足时才显示左右滚动控制；`toolbarIconOnly: true` 可让门户默认只展示图标，窄屏空间不足时中间 workbar 插槽会隐藏。

基座用户菜单提供个人信息、修改密码、登录、注册和退出登录的稳定动作出口。Demo 的 `main-a/src/mock/` 仅用于演示 `admin/admin`，生产项目应接入自己的 SSO/登录服务。页面级隐藏菜单、Tabs、面包屑或锁定菜单使用 `useBiuContext().setLayoutOverrides`，不把这类一次性状态写入菜单 Store。接口字段、Bridge、更新清单和脱敏规则见 [数据规范](./data-contracts.md)。

基座默认对未知深链显示 404；需要在业务页面、权限接口或自定义错误出口展示 HTTP 状态时，可使用 `@biugle/biu-runtime` 的 `BiuStatusView`，支持 400、401、403、404 和 500，并复用统一的错误详情脱敏与复制样式。认证门禁负责未登录用户的 401 场景，权限判断仍由业务或后端接口决定。

### Tooltip

菜单选项面板中的展开/折叠全部、单目录/多目录、显示/隐藏目录标题和单栏/双栏状态统一由 Menu Store 管理。双栏模式切换一级目录时，全部展开/折叠只作用当前右侧菜单区域，不会重置其他区域。

基座内置 `Tooltip`，默认只有文本真实溢出时才显示黑色气泡；也可以通过 `layout.tooltip` 统一调整自动 Tooltip 行为和方向：

```ts
layout: {
  tooltip: {
    onlyOverflow: true,
    placement: "TOP_RIGHT",
  },
}
```

业务组件需要单独使用时，从 `@biugle/react-components` 引入 `Tooltip`。`placement` 支持 `TOP_RIGHT`、`TOP_LEFT`、`BOTTOM_RIGHT`、`BOTTOM_LEFT`、`RIGHT`、`LEFT`；直接使用组件包时额外引入 `@biugle/react-components/styles.css`。

弹层由基座挂载到宿主文档，并在窗口边缘自动翻转和限位；点击宿主空白区域、按 Escape、宿主失焦或切换到 iframe 时关闭。远程 APP 的 pointer 事件不会冒泡到 Portal，因此基座同时监听 iframe focus/blur，保证搜索、通知、菜单选项、收藏和最近使用弹层不会残留。

### Message 与更新检测

基座提供不依赖框架的消息 API，React、Vue、原生 HTML 页面都可以调用：

```ts
import { biuMessage } from "@biugle/react-components";

biuMessage.success("保存成功");
biuMessage.warning("请先选择一条记录");
const id = biuMessage.error("请求失败", { duration: 0 });
biuMessage.close(id);
biuMessage.clear();
```

消息层是顶部居中的 Toast，使用当前基座主题；不要在子应用内重复实现全局 Toast。需要发布后检查远程更新时，在 `biu.config.ts` 配置 `updateCheck: { enabled: true }`，Runtime 会建立一次 manifest 基线，并在用户导航时使用 `cache: "no-store"` 加时间戳参数检查 `buildId`；缺少 `buildId` 时回退比较原始清单文本。出现更新只提示用户刷新，不会轮询、自动刷新或强制打断用户操作；启动时网络失败会在下一次用户操作时重新建立基线。

React 项目从统一的 `@biugle/react-components` 入口使用独立的 `fire` 方法将内容挂载到 `body`。标准 Dialog/Drawer 仍可直接使用：

```tsx
import { Drawer, Dialog, fire } from "@biugle/react-components";

fire(Dialog)({ title: "详情", children: <Profile /> });
fire(Drawer)({ title: "筛选", placement: "right", children: <Filter /> });
```

任意 React Node 也可以直接挂载并通过句柄关闭：

```tsx
import { fire } from "@biugle/react-components";

const mounted = fire(<CustomPanel />);
mounted.close();

fire.render(({ close }) => <CustomPanel onClose={close} />);
```

`fire(Component)(props)` 会注入 `open` 与 `onOpenChange`；`fire.node(node)` 挂载现成 React Node，`fire.render(({ close, update }) => node)` 适合需要显式控制句柄的自定义内容。所有挂载都会创建独立 body 容器，关闭时卸载 React Root 并移除容器。业务表单和表格分别从 `@biugle/react-form`、`@biugle/react-table` 引入，不塞进基座包。

### 生命周期与应用通信

通过 `runtimeHooks` 注入生成项目：

```ts
// src/runtime-hooks.ts
import { createBiuEventBus } from "@biugle/biu-runtime";

export default {
  eventBus: createBiuEventBus(),
  lifecycle: {
    onShellLifecycle: (event) => console.log("shell", event),
    onNavigation: (event) => event.to.path !== "/blocked",
  },
};
```

```ts
runtimeHooks: {
  source: "./src/runtime-hooks.ts";
}
```

页面内使用 `const { events } = useBiuContext()`，通过 `events.publish` 和 `events.subscribe` 通信；iframe APP 使用受 Origin 校验的结构化 `APP_EVENT` 转发。

`Slider` 用于连续或范围数值：单值使用 `value`/`defaultValue`，范围使用 `range` 与 `[start, end]`，并可配置 `min`、`max`、`step`、`marks`、`dots`、`tooltip="hover" | "always" | "never"`、`vertical`、`reverse`、`disabled` 和 `opacity`（0 - 1）。`hover` 在悬浮或聚焦时显示值，`always` 常驻显示，`never` 隐藏；旧的 `auto` 值兼容为 `hover`。`onChange` 适合实时联动，`onChangeComplete` 适合拖动结束后的提交；可见轨道和原生滑块使用一致的端点，数值提示使用浅色浮层；天气、音量、亮度、评分、透明度和 Form.Item 绑定案例位于组件能力与 Form Demo。

APP 默认以 iframe 加载。APP 内 Drawer/Modal 只覆盖 iframe，`useBiuOverlay()` 可让 Portal 遮罩宿主导航区。不同域名之间不传 Token、DOM 或任意 HTML。未来的 qiankun/Wujie 通过 Loader 边界增加，不改变当前默认方案。

## 清理与发布

源码保留 `.husky/pre-commit`，忽略 `.husky/_/`；`.biu/`、`dist/`、日志、缓存、coverage 和临时记录都不提交。交付前运行根目录 `pnpm verify`，并确认 Portal/APP 可以用各自根地址独立访问。

`TableResizeShowcase` 另有最小/最大列宽边界与仅行高调整的独立案例，方便逐项验收。
