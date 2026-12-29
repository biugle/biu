# Vercel 原生 Git 部署

本文记录 biu Demo 使用 Vercel 原生 Git 部署的标准配置。部署仓库为：

```text
git@github.com:biugle/biu.git
```

推荐使用 Vercel 的 Git 集成：针对 `dev` 的 Pull Request 和推送生成 Preview，推送 `main` 后自动生产部署，不需要 `VERCEL_TOKEN`、`VERCEL_ORG_ID` 或 npm Token。

## 一次性创建六个 Project

在 Vercel 中导入同一个 GitHub 仓库，创建以下六个 Project：

| Project          | 域名                   | Demo 项目       | Output Directory                            |
| ---------------- | ---------------------- | --------------- | ------------------------------------------- |
| `biu-portal-a`   | `biu-a.biugle.cn`      | `main-a`        | `examples/dev-demo/apps/main-a/dist`        |
| `biu-portal-b`   | `biu-b.biugle.cn`      | `main-b`        | `examples/dev-demo/apps/main-b/dist`        |
| `biu-react-app`  | `biu-s.biugle.cn`      | `child-app`     | `examples/dev-demo/apps/child-app/dist`     |
| `biu-vue-app`    | `biu-vue.biugle.cn`    | `vue-child`     | `examples/dev-demo/apps/vue-child/dist`     |
| `biu-html-app`   | `biu-html.biugle.cn`   | `html-child`    | `examples/dev-demo/apps/html-child/dist`    |
| `biu-custom-app` | `biu-custom.biugle.cn` | `layout-custom` | `examples/dev-demo/apps/layout-custom/dist` |

## 统一 Project 配置

每个 Project 都使用：

```text
Root Directory: ./
Framework Preset: Other
Node.js: 22
Install Command: pnpm install --frozen-lockfile
```

不要选择 `Node` 预设。`Node` 预设会在静态构建完成后继续寻找 `server.js`、`index.js` 等服务入口，并产生 `No entrypoint found` 错误。

Build Command 按 Project 分别配置：

```bash
# biu-portal-a
pnpm build && pnpm --filter main-a biu build --all --env prod

# biu-portal-b
pnpm build && pnpm --filter main-b biu build --all --env prod

# biu-react-app
pnpm build && pnpm --filter child-app biu build --all --env prod

# biu-vue-app
pnpm build && pnpm --filter vue-child biu build --all --env prod

# biu-html-app
pnpm build && pnpm --filter html-child biu build --all --env prod

# biu-custom-app
pnpm build && pnpm --filter layout-custom biu build --all --env prod
```

`Root Directory` 必须保持仓库根目录 `./`，不能设置为 `examples/dev-demo/apps/main-a` 等子目录，否则无法解析根目录的 workspace 依赖和 `pnpm-lock.yaml`。

## 域名与 DNS

在每个 Project 中打开 `Settings → Domains → Add`，添加对应域名。然后按照 Vercel 页面显示的记录，在 DNS 服务商添加 CNAME。常见形式如下，最终以 Vercel 提示为准：

```text
biu-a       CNAME    cname.vercel-dns.com
biu-b       CNAME    cname.vercel-dns.com
biu-s       CNAME    cname.vercel-dns.com
biu-vue     CNAME    cname.vercel-dns.com
biu-html    CNAME    cname.vercel-dns.com
biu-custom  CNAME    cname.vercel-dns.com
```

## 生产配置检查

Portal A/B 当前生产配置已经使用正式域名：

- 门户切换：`https://biu-a.biugle.cn`、`https://biu-b.biugle.cn`
- React 子应用：`https://biu-s.biugle.cn`
- Vue 子应用：`https://biu-vue.biugle.cn`

远程应用的 `APP_URL` 和 `ALLOWED_ORIGINS` 必须使用实际部署域名，并保持精确匹配。HTML 和 Custom 是独立 Demo，不需要放入 Portal 的 `remoteApps`。

当前菜单配置为 `/api/menu/portal-tree`，正式环境若没有同源后端接口，需要替换为实际 API 地址；仅在 Demo 验收时使用本地 fallback。

仓库根目录已有 `vercel.json`，提供 SPA 深层路径回退，无需为六个 Project 重复创建配置文件。

首条规则为 `/`、`/index.html`、`/manifest/index.json` 与 `/manifest/routes.json` 设置 `no-cache, no-store, must-revalidate` 并继续匹配。随后优先服务现有文件，仅把无扩展名的页面路径回退到首页。缺失脚本、样式和清单返回带 `no-store` 的 404。内容哈希资源仍按文件名缓存。部署时应在最终域名验证这些响应头，CDN 可能另有策略。

Runtime 对明确的动态模块/chunk 加载错误会按“页面 + 资源”在 `sessionStorage` 中记录 10 分钟冷却，并自动刷新一次；同一失败重复出现或浏览器阻止访问 `sessionStorage` 时显示错误说明和手动刷新入口。普通业务异常（例如普通 `.reduce` 错误）不会触发自动刷新。`pnpm verify:vercel-routing` 会检查静态文件优先、缺失资源 404、入口不缓存等关键规则。

旧资源 `/b46ebfbd.js` 曾返回 200 HTML。每次发布后复验旧资源 404、当前 JS 的 MIME、深链接和清单。构建清单的 `buildId` 应在同一站点的两份清单中一致。哈希无法保留旧文件，长期打开页面的刷新提示仍需跨部署验证。最近实测见[交付审计](final-delivery-review.md)。

## 日常部署

六个 Project 配置完成后，日常通过 Pull Request 审查并合入受保护的 `dev`；Vercel 为 `dev` 提供 Preview。准备发布时审核 `dev` → `main`，合并后分别构建并部署六个 Project 的 Production。`pnpm verify:vercel-routing` 会回归资源路由。不要直接 push 到 `main`，也不要同时为同一个 Project 配置 Vercel CLI 部署，避免绕过检查或重复构建。

仓库中的 `.github/workflows/deploy-demo.yml` 仅在手动触发时构建和上传验收产物（保存 7 天）。main 的 Release workflow 已通过 `pnpm verify` 覆盖全部 Demo 构建；实际 Vercel 部署由原生 Git 集成执行。

## 故障排查

| 现象                   | 检查项                                                                      |
| ---------------------- | --------------------------------------------------------------------------- |
| `No entrypoint found`  | Framework Preset 改为 `Other`，不要使用 `Node`                              |
| 找不到 workspace 包    | Root Directory 改回 `./`，Install Command 使用 frozen lockfile              |
| 刷新深层路径 404       | 确认 Project 使用仓库根目录的 `vercel.json`                                 |
| 构建成功但页面空白     | 检查 Output Directory 是否为对应 Demo 的 `dist`                             |
| 远程 APP 无法加载      | 检查 `APP_URL`、`ALLOWED_ORIGINS`、域名 HTTPS 和浏览器控制台                |
| 页面停留后进入路由报错 | 确认 `index.html` 未被长时间缓存；缺失的哈希 JS 应返回 404，而不是 200 HTML |
