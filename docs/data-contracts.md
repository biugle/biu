# Biu 数据规范

本文件定义基座与门户、独立 APP、后端接口之间交换的数据边界。Demo 的 `src/mock/` 只提供示例数据；生产环境必须替换为权限接口、SSO 或业务服务，不把 Demo 账号、Token 或 Cookie 写入基座配置。

## 通用接口响应

```json
{ "code": 0, "message": "", "data": {} }
```

`code === 0` 才表示成功。失败时基座显示 `message`，不把请求头、Cookie、Token、密码或 session id 放入错误详情。

## 请求时限与稳定请求键

HTTP 客户端为请求方法、baseURL、URL、参数和请求体分别保留边界。直接传入的 `URLSearchParams` 按序列化顺序参与去重，保留同名多值。请求头钩子写入的 signal 与调用方 signal 一起生效，准备阶段已取消的请求不会挤掉同签名在途请求。

菜单、目录和权限接口的 `menu.requestTimeoutMs` 默认 10,000ms，合法范围为整数 1,000–120,000ms。时限覆盖从发起请求到完整 JSON 响应体读取；仅响应头到达不能解除 deadline。响应体停滞同样进入超时错误和既定权限失败处理，格式无效的 JSON 返回响应格式错误。

HTTP、Query 标准层和 Table 查询层各自的 `stableSerialize` 用于稳定序列化、请求标识或查询键。数组与对象都维护当前递归路径的循环检测，循环引用使用既有 `[Circular]` 标记，重复共享引用按其内容序列化，键顺序保持稳定；非循环数据的序列化与缓存键保持兼容。实际 JSON body 仍须满足 JSON 可序列化要求。

HTTP 请求 body 直接为 `FormData`、`Blob`、`ArrayBuffer` 或其视图（包括 `DataView` 和 TypedArray）时，客户端内部的重复请求 signature 另外使用对象 identity；不同对象即使内容、MIME 或大小相同也可以并发，同一对象且其余 method/URL/params 相同仍替换前一个请求。identity 仅存在于该 client 的 WeakMap，不读取上传内容、不持久化；公开 `stableSerialize` 的输出保持兼容，内部上传 Key 不遍历二进制字节。

Query 的 `normalizeBiuListResponse` 按既定优先级读取 `items`、`records`、`results` 或 `data` 内的列表字段，只将数组作为 `items`。被选中的列表值为对象、数字、字符串等异常类型时归一为空数组；有效 `total`/`totalResult` 仍保留，缺失或无法转换为有限数值的 total 回退到归一后数组长度（空数组为 0），不会读取异常列表的 `length` 或抛出空值错误。该适配不会改变服务端业务字段或 Table 的查询状态。Table 的 `normalizeQueryTableResponse` 同样先验证数组，再用安全列表长度计算 total 回退；异常列表配合缺失/非法 total 得到 `{ items: [], total: 0 }`，显式有效 total 保留，原响应别名及选择优先级不变。

## 批量文本与筛选参数

`ProTextField` 的字段值仍是文本字符串，`onChange(value: string, items: string[])` 同时给出已提交文本与派生列表。普通输入即时回传原文；失焦时按已开启的分隔符解析、去掉空项并格式化。格式化导致文本变化时，再通过 `onChange` 回传规范文本和列表。批量应用按当前规则解析，再以换行连接有效项后提交。`items` 始终 trim、去空项并保留原有顺序和重复值，不自动去重或排序。取消草稿或异步 `onApply` 返回 false 时，查询状态和已提交字段值不变。

`splitString(str, separatorIncludesSpace = false, separatorIncludesComma = false)` 始终按换行/回车分割。空白和中英文逗号是独立可选规则，均默认关闭；未开启时保留词组内部空白和逗号。函数保持旧的一/二参数调用兼容，并对空字符串、纯空白和运行时非字符串输入返回 `[]`。

```ts
import { splitString } from "@biugle/react-components";

const value = "华东，华南\n唐宁";
const items = splitString(value, false, true);
// ["华东", "华南", "唐宁"]
```

组件不会把列表自动转换成 HTTP query/body 参数，也不决定接口需要字符串、数组还是重复参数。页面可只保存 `queryParams.keyword: string`；接口适配层根据后端契约明确解析和转换。主筛选区和更多筛选 Drawer 必须共享同一份受控状态，不能维护两套待提交查询值。

标准区域 Table 页的 `queryRegionRows(keyword, channel)` 是项目内的脱敏查询示例：关键字显式开启中英文逗号分割、保留内部空格，并转为小写；任意关键字匹配 `region`、`channel` 或 `manager` 即命中（关键字之间为 OR），渠道选择与关键字结果为 AND。空关键字列表不限制搜索范围。此规则由页面 `api.ts` 提供，不作为公共 Table 或 ProTextField 的默认业务过滤契约。

## Table 尺寸状态与余量分配

`Table`/`ProTable` 的列宽受控状态为 `Record<string, number | string>`，key 使用 `Column.key`；数字单位为像素，未主动调整的 fixed CSS/百分比宽度保留其原有表示。`actionColumn` 默认按浏览器视口宽度响应式设为 60px（小于 560px）、160px（560–799px）或 190px（800px 起）；显式列宽和受控映射优先。操作单元格里的 icon-only `ButtonList` 默认槽位上限为 1/3/5（都包含更多按钮），并受实际单元格宽度约束；调用方自定义 `maxCount`/`compactMaxCount` 优先。宽度状态回调与持久化不得把未调整的默认操作列冻结为测量像素。

`fillRemainingSpace?: boolean` 默认 true。表格使用一个稳定的动态普通列：显式 `elasticColumn` 指定的列；未指定时使用最后一个可见普通叶子列。调整其他普通列时，以该列作为固定平衡点，从当前提交宽度逐步调整，不会把动态角色交给相邻列，也不会在每次提交后重新拉满视口。直接调整动态列时，由最近的前置普通列等量反向补偿；两列任一达到目标边界后拖动停止，不会继续缩小动态列并在尾部产生新空白。动态列扩宽时可先消耗已有填充槽余量。其他普通列优先由动态列吸收变化，动态列达到边界后再由前置普通列承接；可接受增量受目标列和补偿列总边界容量约束。自动填充和平衡可超过 `maxWidth`，用户直接拖动仍遵守目标列的 `minWidth`/`maxWidth`。fixed、操作列及选择/展开辅助列不参与补偿。`fillRemainingSpace=false`、`elasticColumn=false` 或 `scroll.x="max-content"` 进入精确内容宽度的独立调整模式，不自动填充或补偿。

`onColumnWidthsChange(widths)` 一次回传包含提交后余量再分配的完整映射，调用方应应用整份新状态，不能只保存主动拖动列而丢弃其它普通列的最终宽度。当前手动宽度保护会在受控调用方接受新映射期间保留；外部重置/替换宽度映射或列结构变化会清除保护。`onColumnResize(key, width)` 仅报告主动调整目标；两个回调中的目标值一致，自动填充不能将它重新拉宽。无有效增量的操作不触发这两个回调。

```ts
type TableSizingState = {
  columnWidths: Record<string, number | string>;
  fillRemainingSpace: boolean;
};

const defaultSizingState: TableSizingState = {
  columnWidths: {},
  fillRemainingSpace: true,
};
```

尺寸状态属于页面的布局偏好，可放入标准页面 `storeState` 并通过 `dispatcher.setStoreState` 更新；接口查询条件继续放入 `queryParams`。尺寸回调不自动改写业务字段或生成 HTTP 参数。连续调整期间，已手动调整的普通列宽保持受保护，动态列 key 保持不变；调整其他普通列时，以这个动态列为固定平衡点，从当前宽度逐次变化，避免切换列或重新自动填满。直接调整动态列时，前置普通列等量反向补偿，任一列到达边界后本次拖动停止，避免新建尾部填充空白；后续拖动继续使用同一动态角色。视口变化继续保留这些手动宽度；外部宽度映射变化、重置或列结构变化会释放保护，等价的 columns 数组副本不应被当成重置。

## 菜单树与权限

CLI 使用项目配置的 `locale` 和 `locales`，通过 `normalizeBiuLocale` 得到菜单、目录和权限请求的语言。未提供语言列表或列表为空时使用内置中英文。命令行 `--lang` 控制 CLI 文案。接口 URL 已有的其他查询参数会保留。

构建按完整目录链合并元数据。权限既可用 `permissionCode`，也可用完整 `menuKey`，例如 `North/PageA`。仅 `MENU` 节点匹配本地页面，同名目录不会单独选中页面。只配置权限接口时，`discoverProject().menus` 也返回过滤结果，`fallbackMenus` 保留原始本地树。

**升级注意**　配置了 `permissionCodesUrl` 后，普通发现遇到请求或数据格式错误会中止，即使 `menu.fallback: true` 也一样。部署前为 CLI 配置绝对 HTTP(S) 地址。仅在显式 `--all` 且未禁用 fallback 时，可在权限接口不可用的情况下排查全量页面。浏览器仍按实际权限加载导航，服务端负责业务授权。

菜单树接口必须使用当前语言查询：`GET /portal-tree?portalCode=main-a&rootCode=PortalMainA&locale=en-US`；目录树同样携带 `locale`。新建菜单的 Code 和 path 每一段使用首字母大写驼峰，不使用短横线；`portalCode`、appId 和其他外部系统标识仍是独立字段。切换语言或调用 `reloadMenus()` 后，Runtime 会重新请求并按稳定菜单 Key 恢复 Tabs、收藏和最近使用记录。

```json
{
  "code": 0,
  "data": [
    {
      "code": "SystemConfig",
      "type": "DIRECTORY",
      "titleKey": "系统配置",
      "icon": "settings",
      "children": [
        {
          "code": "PageA",
          "type": "MENU",
          "target": "APP",
          "titleKey": "基本信息",
          "appId": "child-app",
          "appPath": "/PageA",
          "permissionCode": "SystemConfig:PageA"
        }
      ]
    }
  ]
}
```

菜单 `code`、`type`、`target`、`path/appPath` 必须通过 CLI/Runtime 校验。一级目录是双栏模式的分组来源，目录和菜单可以同级，目录可以继续递归。普通菜单不配置图标；目录图标只接受显式配置，不通过标题或 Code 猜测。权限接口返回 `string[]`，启用权限接口后接口失败按 fail-closed 处理。

### 菜单 URL 与唯一身份

菜单页面的标准宿主 URL 由完整的目录 `code` 链路生成，示例：

```text
menuKey:   SystemConfig/SystemBasic/PageA
routePath: /SystemConfig/SystemBasic/PageA
```

`menuKey`/`routePath` 不使用标题，因此不随语言切换变化。后端如果提供以菜单 Code 结尾的完整 `path`，它就是 `routePath`；否则基座按菜单层级 Code 生成 `routePath`。同名末级菜单必须依靠完整链路区分。单段 `path` 只作为旧业务路由兼容别名，只有唯一时才允许解析，不能作为权限或审计的唯一身份。`appPath` 是远程 APP 在 iframe 内部使用的页面路径，与宿主 `routePath` 分离。独立 APP 的 CLI 合成根会标记 `__BIU_SYNTHETIC_ROOT`，不进入分享 URL 和面包屑。

权限接口和审计事件应至少关联 `permissionCode`、`menuKey`、`routePath`、`portalCode`、`appId`；Runtime 优先匹配后端 `permissionCode`，也支持完整 `menuKey` 作为权限值。前端导航 API 对重复 Code 必须使用 `navigateByKey()`，不能按 URL 最后一段或重复 Code 猜测页面。

## 语言资源

`localeUrl` 是可选的业务语言资源入口，Runtime 会追加 `locale` 查询参数，也支持 URL 中的 `{locale}` 占位符。推荐响应：

```json
{
  "code": 0,
  "data": {
    "key": "en-US",
    "desc": "English",
    "translation": { "系统配置": "System configuration" }
  }
}
```

也兼容 `translations`、`messages` 字段或以 locale 为 key 的资源对象。缺少目标语言时按英文、中文、key 回退；无效资源不应阻断菜单和页面启动。

Runtime 的 `localeUrl` 响应每次叠加到内置同语言基础资源，业务 `translation` 的同名 key 优先；不会把上一份业务覆盖继续合并进新响应。因此，同语言调用 `reloadLocale()` 移除某个业务 key 后，内置 key 恢复基础值，其他缺失 key 走既定回退。资源加载或重载会更新 `useBiuI18n().$t` 的引用，使依赖 `$t` 的表头、API 说明等 memo 内容同步刷新；影响当前翻译的英文/中文回退资源变化也会触发更新。该订阅不触发额外的 `localeUrl` 请求。

这只是 Runtime 加载业务资源的组合策略；独立 `@biugle/biu-i18n` 的 `addLocale(resource)` 仍整体替换该语言资源，不改成公开的 merge API。业务资源仍以中文原文为 key，中文和英文各自维护。

文档标题也在业务资源到达和同语言重载后同步更新。Vue/HTML 项目直接订阅公共 I18n 处理自己的正文，并在卸载时取消订阅；HTML Demo 的 `data-biu-locale` 是项目 Adapter 的叶节点标记，不是 Runtime 协议或自动 HTML 翻译能力。

## Portal 与 APP 配置

```ts
remoteApps: {
  "child-app": {
    APP_URL: "https://app.example.com",
    ALLOWED_ORIGINS: ["https://app.example.com"],
    OVERLAY_MODE: "IFRAME"
  }
}
```

`APP_URL` 只允许 HTTP(S)，跨域时必须有精确 `ALLOWED_ORIGINS`。Portal 与 APP 分别构建和部署，Portal 不打包 APP 页面源码。

独立 APP 的开发/生产布局通过 `layout.includeInDevelopment` 和 `layout.includeInBuild` 分开控制；新标准 APP 模板默认只在开发服务展示模拟布局，显式选择 `custom` 的 APP 默认保留自有布局。生产构建可通过 `includeInBuild` 覆盖该默认值。为兼容旧项目，字段缺省时保留原有布局输出；Portal 总是保留自己的布局。该策略只影响 CLI 生成入口中的布局与 CSS 导入，不改变 Runtime、页面路由或 Portal iframe 的 APP 加载契约。

## Layout 水印与代码渲染

官方 Layout 可通过 `layout.watermark` 启用原生水印；该配置只包含展示参数，不包含用户身份、Token 或业务数据：

```ts
layout: {
  watermark: {
    enabled: true,
    text: ["Biu", "内部系统"],
    color: "#64748b",
    opacity: 0.12,
    rotate: -20,
    gap: [120, 90],
  },
}
```

`@biugle/watermark` 的 `createWatermark(target, options)` 返回 `update`/`destroy` 句柄；它是独立的 framework-neutral 包。`@biugle/render-code` 的 QR/Barcode 输出为 data URL、canvas 或 SVG，不进入 Bridge、菜单和认证协议。

## 通知

```ts
type Notification = {
  id: string;
  title: string;
  description?: string;
  time?: string;
  read?: boolean;
};
```

Demo 可在 `src/mock/notifications.ts` 提供数组；生产可以由接口返回同一结构。通知按钮只负责展示和关闭，不在基座内假设已读接口。

## 用户与认证

```ts
type AuthContext = {
  mode: "SSO" | "NONE";
  authenticated: boolean;
  user?: {
    id?: string;
    name: string;
    role?: string;
    avatar?: string;
    roles?: string[];
    permissions?: string[];
    extra?: Record<string, unknown>;
  };
};
```

`extra` 只允许非敏感业务扩展字段。Bridge 的 `publicAuthContext` 会过滤身份扩展中匹配常见凭据字段名的键（例如 Token、API Key、Access Key），作为额外兜底；Store 不自动脱敏任意输入，字段名过滤也无法从任意值中可靠判断秘密信息。调用方必须保证 Token、Cookie、密码和 session id 留在 SSO Cookie/网关，禁止写入 Runtime Store、生成入口或 `postMessage`。基座通过 `login/logout/refreshAuth/setAuth` 暴露状态出口，实际认证由门户或统一身份服务决定。

`@biugle/biu-store` 的 `useBiuAuthStore` 通过 `context` 字段唯一持有认证状态，`useBiuAuth()` 直接读取该源。`useBiuPreferenceStore` 与兼容别名 `useBiuStore` 状态中的 `auth` 仅投影同一份 context，供旧 Hook、`getState()` 和 `subscribe()` 继续使用，不维护第二套认证状态。旧 `setAuth`、`initialize({ auth })` 以及包含 `auth` 的原始 `setState` 写入都转交 Auth Store；登录、退出和 `clear()` 后投影同步更新，偏好修改不会覆盖认证状态。

默认认证页的账号、密码字段和登录/注册动作使用 `@biugle/react-components` 的 `TextField` 与 `Button`。Runtime 状态页、错误边界和远程 APP 重试使用 `Result`、`Alert`、`Button` 与 `biuMessage`；脱敏错误堆栈有意保留为只读 `<pre>`。个人信息与修改密码面板仍由 Portal 插槽负责，Demo 面板也使用同一套公开控件；真实项目自行提交和校验接口，密码不进入 Runtime 状态。

当 `auth.required === true` 时，未认证状态只渲染无导航认证页，不渲染 Header、Sidebar、Tabs 或 Breadcrumb；退出登录会清空当前页面状态并进入 `loginRoute`。登录和注册共用一个 `portalSlots.authPage` 组件，通过 `mode: "LOGIN" | "REGISTER"` 切换。未自定义时使用基座默认认证页，实际项目可在组件内调用 `useBiuAuthContext()` 与 SSO/业务接口完成认证。

用户菜单的个人信息与修改密码不是菜单路由。Portal 可传入 `portalSlots.profilePanel`、`portalSlots.passwordPanel`，面板函数接收 `close()`，由 `@biugle/react-components` 的 Pro `Dialog` 负责遮罩、Esc 和点击空白关闭；个人信息从 `auth.user` 读取或通过 `setAuth()` 更新，密码提交由 Portal 自己调用后端接口，基座不保存密码。

配置身份只用于 Shell 的首次初始化；随后 Shell 与 Portal iframe Loader 唯一读取 `useBiuAuthStore.context`。`clear()` 或 `setAuth(undefined)` 保留空身份，不回退旧配置或先前的 HOST_CONTEXT，也不会因布局或存储作用域更新恢复旧用户。登录、身份刷新、退出和清空后均发送当前经 `publicAuthContext` 脱敏的 `HOST_CONTEXT.AUTH`，不重新创建 iframe，也不重新触发 Loader 生命周期。`auth.enabled=false` 关闭默认认证入口，但不阻止项目自定义身份上下文同步。

`createBiuStore` 保留 Zustand 原生 `getInitialState()` 的稳定首次快照及 actions，供 SSR/hydration 使用；reset 仍通过 `initialState` 工厂重新生成数据，不替换该初始快照。

## 菜单本地状态

切换 Portal 或环境后，先恢复新作用域的标签，再允许写入。浏览器前进或后退会按完整 Key 恢复已关闭的标签并重新创建页面，离开原页面时清理布局覆盖。关闭标签需要跳转时，`BEFORE` 返回 `false` 会保留原标签及其缓存。只有活动 iframe 能控制宿主遮罩。

- 收藏：`localStorage`，按 `PORTAL_CODE + ENVIRONMENT` 隔离，最多 100 条。
- 最近使用：`localStorage`，同一 scope，最多 10 条，保存稳定 menu key 和当时的中文路径快照。
- Tabs：`sessionStorage`，按同一 scope 保存顺序和当前页。
- 语言、主题、方向、时区：`sessionStorage`，按同一 scope 保存；缓存不存在或缺少某个字段时保留该字段的项目配置，例如 dark/rtl/UTC。缓存明确提供的字段先归一化再覆盖配置；显式非法值回退合法默认值。

偏好 session 记录只写 `locale`、`theme`、`direction`、`timezone`，不写兼容 `auth` 投影、用户身份或其他 Store 字段。修改偏好后也只能持久化这四项；切换 storage scope 不从缓存恢复或清除认证状态，auth 始终由 Auth Store 与身份服务管理。

旧收藏/最近使用记录不因后端菜单变化强行删除；点击后由页面不存在兜底负责提示。

## Bridge 与生命周期

宿主向 APP 发送 `HOST_CONTEXT`，包含 `PORTAL_CODE`、`ENVIRONMENT`、`LOCALE`、`THEME`、`DIRECTION`、`TIMEZONE`、`CURRENT_CODE`、可选布尔值 `HOST_ACTIVE` 和脱敏 `AUTH`。`HOST_ACTIVE` 表示该 APP 路由当前是否在 Portal 中激活；值为 false 时，子应用可暂停轮询、动画或其他高成本后台工作，未使用该字段的旧 APP 可忽略。`keepAlive: true` 的 Portal 远程 APP 路由由宿主持有并隐藏 iframe，因此 Vue、React、HTML 等子应用无需自行缓存；关闭标签或卸载 Shell 时销毁 iframe。自定义远程 Loader 通过 `active` 属性收到同一激活状态。APP 可发送带自身 `VERSION` 的 `BIU_READY`、`UI_OVERLAY_STATE`、`APP_EVENT`；宿主只在已校验的 iframe Origin 上接受版本握手。远程 Loader 生命周期包含 `LOAD_START`、`READY`、`ACTIVATE`、`DEACTIVATE`、`ERROR`、`UNLOAD`，Shell 另有 `MOUNT`、`UNMOUNT` 和导航 `BEFORE`/`AFTER`/`ERROR` 钩子。遮罩和事件只传结构化状态，不传 HTML、DOM、脚本、Token 或 Cookie。

同文档 `@biugle/biu-events` 的 `clear(name)` 清空当前同名订阅，`clear()` 清空当前全部订阅。清空后可重新订阅；旧 unsubscribe 句柄只影响其原订阅 bucket，重复调用或延迟调用不会移除随后建立的新订阅。事件 publish 使用订阅快照，单个订阅异常交给 `onError`；`onError` 自身同步抛错也被隔离，不阻断后续订阅接收同一事件。事件 payload 与同文档状态的生命周期由调用方管理，跨 iframe 转发继续经过 Bridge 校验。

`APP_EVENT` 接收端同时校验协议、Origin 和真实窗口来源：Portal 只接收所属 iframe 且 `APP_ID` 匹配的消息；APP 只接收父窗口且 Origin 匹配的消息，提供 `APP_ID` 时也必须与当前 APP 一致。宿主入站事件只在 APP 的基础事件总线本地分发，不通过包装的 `publish` 再回传宿主，避免回声或重复处理；APP 本地产生的事件仍本地分发并向已验证的宿主转发。`PAYLOAD.source` 是事件来源标识，不代替 `MessageEvent.source`、Origin 或 `APP_ID` 的安全检查。

`postBiuMessage(message, targetOrigin?)` 只有省略 `targetOrigin` 时才推断父 Origin；显式目标必须是合法的 HTTP(S) URL，空字符串、非法值或已拒绝的目标不能重新回退到未校验的父 Origin。Runtime 将 `parentOrigin(hostOrigins)` 的结果作为显式目标；未知或被拒绝的宿主不会收到事件、认证动作、就绪消息或 `useBiuOverlay` 通知。

## 更新与错误

`manifest/routes.json` 包含 `buildId`、`appId`、`environment`、`portalCode` 和 `selectedCodes`。生产构建的 `manifest/index.json` 与其共享这些值，并额外包含 `version: 1`、可选的 `packageVersion`、入口 `entry`、页面资源 `apps` 与 `staticDir`。远程 APP 的 `files` 为空，其页面资源由子应用发布。Runtime 首次建立基线，用户导航等操作按需检查，优先比较 `buildId`；同一 update checker 实例发现新版本最多提示一次，并发导航的请求完成后也遵守此限制；清单不是合法 JSON 或没有 `buildId` 时回退比较原始文本。不轮询、不自动刷新，首次成功读取的快照成为基线；启动初始化请求迟到成功或失败都不能覆盖或清除并发导航已建立的基线，后续检查继续比较该快照。语言切换不重建检查器或重置基线，提示使用触发时的当前语言；卸载、关闭检查或更换 manifest URL 后，旧检查器的迟到响应不再提示。启动时网络失败且尚无基线时，下一次用户操作可建立基线。错误事件只保留脱敏后的错误文本、Code、APP ID 和组件上下文；错误界面支持复制详情。

`auth.enabled=false` 表示关闭基座默认登录/注册入口；自定义认证仍由项目负责。`AUTH_ACTION` 只接受来自 `remoteAppOrigins` 或任一 `remoteApps.*.ALLOWED_ORIGINS` 的消息；没有配置允许 Origin 时一律拒绝。`APP_EVENT` 的 `PAYLOAD` 为 `{ name, payload, source? }`；事件名为非空字符串且最多 160 字符，`source` 为可选字符串且最多 160 字符。接收后同文档事件总线生成本地 `timestamp`，Bridge 不要求发送方提供时间戳。跨 iframe 必须通过允许的 Origin 校验。React 项目可使用独立的 `fire` 方法将任意 React 内容挂载到宿主 `body` 下，并获得可编程关闭的句柄；业务内容和接口请求不属于基座契约。

```tsx
import { Dialog, Drawer, fire } from "@biugle/react-components";

fire(Dialog)({ title: "详情", children: <Profile /> });
fire(Drawer)({ title: "筛选", placement: "right", children: <Filter /> });

const handle = fire.node(<CustomPanel />);
handle.close();

fire.render(({ close }) => <CustomPanel onClose={close} />);
```

`fire.node(node)` 用于直接挂载已创建的 React Node；`fire.render` 适合需要使用 `close()` 回调的自定义渲染函数。`fire(Component)(props)` 会注入 `open=true` 与 `onOpenChange`，因此自定义弹层可以复用同一套关闭契约。

状态兜底：Runtime 导出 `BiuStatusView`，`status` 可取 `400 | 401 | 403 | 404 | 500`。它只负责统一状态展示、错误详情脱敏和复制，不替业务判断 HTTP 状态；未知菜单深链由 Runtime 自动显示 404，`auth.required` 未通过时显示无导航认证页。

## Portal 自定义工具栏

需要同时支持桌面工具栏和窄屏折叠菜单的门户工具使用 `portalSlots.toolbarActions`。每项至少包含稳定的 `code`、`label` 和 `icon`，可选 `labelKey`、`tooltipKey`、动态 `value(context)`、`content(close)`、`onClick` 与 `mobile`。`value` 每次 locale、theme、timezone、direction 或门户自定义状态变化都会重新渲染，不能把当前部门、角色、时区等业务值写死在基座。任意 `toolbar` ReactNode 只承诺桌面插槽；中间 `workbar` 空间不足时可以隐藏。基座默认工具栏与 Portal 自定义 rail 分开计算宽度，默认自定义 rail 最大约占导航头部 20%，超出显示左右滚动按钮，不挤压通知、搜索、用户信息。
