# `@biugle/http` compatibility with ts-xhttp

The public methods and runtime behavior of `ts-xhttp` are the compatibility baseline. Biu preserves the instance methods, argument order and defaults. The additional `requestRaw` method exposes response metadata.

| Baseline                    | Biu entry                                                                                      | Arguments and defaults                                                | Test coverage                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------- |
| `request`                   | `XHttpClass.request`                                                                           | `(method, url, config = {}, isWhiteList = false)`                     | Typed results, adaptation, cancellation, hooks and errors |
| `requestRaw`                | `XHttpClass.requestRaw`                                                                        | `(method, url, config = {}, isWhiteList = false)`                     | Raw response metadata                                     |
| `axiosRequest`              | `XHttpClass.axiosRequest`                                                                      | `(urlOrConfig, config = {})`                                          | URL and full-config overloads                             |
| `allInRequest`              | `XHttpClass.allInRequest`                                                                      | `(config = {})`                                                       | Method, URL and whitelist                                 |
| `get/post/put/patch/delete` | Same method names                                                                              | `(url, paramsOrData = {}, config = {}, isWhiteList = false)`          | Default arguments and return values                       |
| `postForm`                  | `XHttpClass.postForm`                                                                          | `hasBrackets = false`, `hasIndex = false`                             | Arrays, objects, field names and Content-Type             |
| `postFile`                  | `XHttpClass.postFile`                                                                          | `name = "file"`, `hasBrackets = false`, `hasIndex = false`            | Single and multiple files                                 |
| `upload`                    | `XHttpClass.upload`                                                                            | Alias with the same signature as `postFile`                           | Upload behavior and field names                           |
| Cancellation                | `cancelRequest` / `cancelWhiteListRequest`                                                     | Default cancellation messages                                         | Ordinary, duplicate and whitelisted requests, AbortSignal |
| Hooks                       | `setRequestHeaders` / `requestHandler` / `responseHandler` / `errorHandler` / `requestFinally` | Preserve order and expose `cancelToken`, `cancelRequest` and `signal` | Success, hook failures, response errors and cleanup       |
| Retries                     | `retryConfig`                                                                                  | `{ retry, delay }`                                                    | Network errors, cancellation and explicit exclusions      |
| Instance settings           | `get/setBaseURL`, `get/setHeaders`, `get/setHeader`                                            | Chainable setters                                                     | Empty header values, authorization and timeouts           |
| Utilities                   | `getCancelToken`, `isCancel`, `getInstance`, `create`                                          | Preserve Axios objects                                                | Exports and instance methods                              |

## Compatibility details

- Ordinary objects use stable key ordering. A `URLSearchParams` object passed directly as query parameters or as the request body retains repeated names and their order. Distinct binary upload objects can run concurrently. See the [HTTP guide](./http.md).
- `setRequestHeaders` can edit the config in place or return a copy. The client merges the caller's signal with the hook's signal in either case. An already aborted signal during preparation leaves a pending match in flight.
- Use the positional `isWhiteList` argument for `request`, `requestRaw`, HTTP verb methods and upload methods. `axiosRequest` and `allInRequest` forward `config.isWhiteList`.
- A caller-provided `cancelToken` retains control of cancellation and opts out of duplicate replacement.
- `setHeader(key, "")` preserves an empty string. Omit the value or pass `undefined` to delete the header.
- Errors reject by default. With `rejectErrorPromise: false`, the caller receives the return value of `errorHandler`, or `undefined` if no handler is configured.

## Verification scope

Run `pnpm --filter @biugle/http test` for the [compatibility suite](../../packages/http/test/compatibility.test.ts) and [request behavior tests](../../packages/http/test/http.test.ts). Coverage includes all four bracket/index combinations for `postForm`, all three naming conventions for `postFile`, repeated parameter order, cancellation during preparation and signal listener cleanup. The tests use local adapters. Verify real browser and network behavior separately.

Update this matrix, compatibility tests, migration notes and the changeset when behavior changes.
