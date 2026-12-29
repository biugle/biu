# `@biugle/http` / ts-xhttp 兼容矩阵

`ts-xhttp` 的 `src/index.ts` 公开方法及其运行行为是兼容基线，回归用例随仓库源码维护。当前包保留原有公开实例方法、参数顺序和默认值，并额外提供 `requestRaw` 作为向后兼容的原始响应能力。

| 基线能力                    | Biu 入口                                                                                       | 参数/默认值                                                               | 回归覆盖                                |
| --------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------- |
| `request`                   | `XHttpClass.request`                                                                           | `(method, url, config = {}, isWhiteList = false)`                         | 类型返回、adaptor、取消、Hook、异常     |
| `requestRaw`                | `XHttpClass.requestRaw`                                                                        | `(method, url, config = {}, isWhiteList = false)`                         | 新增原始 response metadata              |
| `axiosRequest`              | `XHttpClass.axiosRequest`                                                                      | `(urlOrConfig, config = {})`                                              | 字符串和完整 config 两种重载            |
| `allInRequest`              | `XHttpClass.allInRequest`                                                                      | `(config = {})`                                                           | method/url/白名单                       |
| `get/post/put/patch/delete` | 同名方法                                                                                       | `(url, paramsOrData = {}, config = {}, isWhiteList = false)`              | 默认参数和返回值                        |
| `postForm`                  | `XHttpClass.postForm`                                                                          | `hasBrackets = false`, `hasIndex = false`                                 | 数组、对象、字段名、Content-Type        |
| `postFile`                  | `XHttpClass.postFile`                                                                          | `name = "file"`, `hasBrackets = false`, `hasIndex = false`                | 单/多文件字段命名                       |
| `upload`                    | `XHttpClass.upload`                                                                            | `postFile` 的兼容签名，新增便捷别名                                       | 复用 `postFile` golden tests            |
| 取消                        | `cancelRequest` / `cancelWhiteListRequest`                                                     | 默认取消文案                                                              | 普通、重复、白名单分组、AbortSignal     |
| Hook                        | `setRequestHeaders` / `requestHandler` / `responseHandler` / `errorHandler` / `requestFinally` | 按旧顺序执行；请求 Hook 可观察 `cancelToken`、`cancelRequest` 和 `signal` | 成功、请求 Hook 异常、响应异常、finally |
| 重试                        | `retryConfig`                                                                                  | `{ retry, delay }`；取消、`not-retry`、`custom-error` 不重试              | 网络错误重试与显式不重试                |
| 实例设置                    | `get/setBaseURL`、`get/setHeaders`、`get/setHeader`                                            | 保留链式返回                                                              | 空 header 值、Authorization、timeout    |
| 工具                        | `getCancelToken`、`isCancel`、`getInstance`、`create`                                          | 保留 Axios 兼容对象                                                       | 导出和实例方法面                        |

## 有意的向后兼容修复

- 普通对象按稳定键顺序比较。直接作为查询参数或请求体传入的 `URLSearchParams` 保留重复字段及其顺序。不同的二进制上传对象可并发，具体规则见 [HTTP 使用说明](./http.md)。
- `setRequestHeaders` 原地修改或返回副本时都能合并调用方与钩子的取消信号。准备阶段已经中止的信号不会导致仍在执行的同类请求被取消。
- `request`、`requestRaw`、各 HTTP 方法及上传方法使用位置参数 `isWhiteList`。`axiosRequest` 与 `allInRequest` 会转发 `config.isWhiteList`。
- 调用方显式传入 `cancelToken` 时，重复请求管理器不替换它；项目可以继续使用 ts-xhttp 的 CancelToken 逃生通道。
- `setHeader(key, "")` 保留空字符串；只有省略 value/传入 `undefined` 才删除 header，避免合法的空 header 被误删。
- 默认错误仍 reject；只有 `rejectErrorPromise: false` 且 `errorHandler` 处理时才返回处理结果。这样保留可诊断异常，同时兼容原有显式吞错配置。

## 验证范围

执行 `pnpm --filter @biugle/http test` 运行[兼容性测试](../packages/http/test/compatibility.test.ts)和[请求行为测试](../packages/http/test/http.test.ts)。覆盖范围包括 `postForm` 的四种 bracket/index 组合、`postFile` 的三种字段命名、重复参数顺序、准备阶段取消及信号监听器清理。测试使用本地适配器，真实浏览器和网络环境需要单独验证。

改变上述行为时同步更新本矩阵、兼容测试、迁移说明和 changeset。
