# biu Architecture Baseline

## Goals and boundaries

biu is a detachable enterprise frontend foundation. Portal and APP are peer projects with independent startup, builds, deployments and domains. A Portal does not bundle APP source; by default it loads an APP through `remoteApps[APP_ID].APP_URL` in an iframe.

Pages are flat by their final Code inside a project. Backend virtual hierarchy may describe portals, directories and permissions, but it does not change the frontend page layout. Runtime abstracts the Loader and lifecycle boundary so future ESM, qiankun or Wujie loaders can be added without changing menu or permission contracts.

## Package responsibilities

See the [public package graph](package-graph.md) for the independent-package and foundation dependency boundaries.

```text
@biugle/biu-cli             project creation, discovery, Rsbuild, manifests
@biugle/biu-i18n            framework-independent locale resources and fallback
@biugle/biu-events          typed same-document event bus
@biugle/biu-bridge          origin-checked cross-window protocol
@biugle/biu-router          menu trees, complete paths, permissions and navigation
@biugle/biu-store           Zustand preferences, auth, menus and Tabs sessions
@biugle/icons              Shared icon entry
@biugle/react-components         UI/Pro components, Message, Tooltip and fire
@biugle/react-form               react-hook-form Form and Form.Item
@biugle/react-table        Table and useQueryTable
@biugle/tanstack-query     framework-neutral Query core and /react bindings
@biugle/http                Axios HTTP client, cancellation, retry, upload and request lifecycle
@biugle/biu-runtime         Shell, loading, lifecycle, auth and orchestration
@biugle/biu-preset          Sidebar/Topbar/Blank/Dashboard/Mobile layouts and CSS
@biugle/biu-adapter-react   official React Adapter
```

Vue, Svelte, Angular and native HTML integrate through an explicit Adapter Contract. The HTML adapter is built into Runtime. APP URLs are environment configuration, not menu protocol data. Every Portal and APP uses `src/pages/index.*` as its fixed root fallback page; `src/pages/_*` directories are internal and are not parsed by the CLI. The root page is independent of Tabs and is the protected fallback tab when Tabs are enabled.

## Project structure

```text
project/
├── biu.config.ts
├── local-routes/index.ts
├── config/{local,dev,test,pre,prod}.ts
├── public/static/
└── src/pages/<Code>/
```

Workspace packages are preferred for shared code. Projects do not generate a second i18n implementation or an ungoverned `src/shared` directory.

## Configuration and compilation

The CLI imports the public I18n and Router entries for locale normalization, full-key metadata merging and permission filtering. Normal builds require a valid response from every configured permission endpoint. See [Menus and permissions](data-contracts.md#menus-and-permissions).

`biu.config.ts` contains stable project configuration; environment differences live in `config/<ENV>.ts`. The priority is `--env` > `BIU_ENV` > the command default. Portal menu, directory and permission APIs use `{ code: 0, message?, data }`. A successful empty menu tree compiles no local pages. Local fallback is used only when the API is not configured or explicitly allows fallback; `--all` is for diagnosis.

The CLI discovers `local-routes/index.ts`, filters the page registry with menu and permission Codes, generates a temporary entry, then invokes Rsbuild/Rspack. Runtime consumes the generated registry and owns navigation, loading, lifecycle and error boundaries.

## Layout and extension

The official presets are `sidebar`, `topbar`, `blank`, `dashboard`, `mobile` and `custom`. Custom is an independent React project that defines its own shell while retaining Runtime Context, authentication exits, errors, update checks and events.

Portal slots are declared through `portalSlots.workbar`, `portalSlots.toolbar` or the typed `toolbarActions` contract. Stable foundation labels use `labelKey`/`tooltipKey`; business values remain Portal or backend data. The same action contract can render desktop controls and a compact mobile menu.

Non-menu foundation pages follow the same public component boundary: the default auth page uses `TextField`/`Button`, Runtime error and remote retry states use `Result`/`Alert`/`Button`, and Demo profile/password panels use public controls. Authentication protocol, business submission and navigation skeleton layout remain outside the component package.

## State, routing and security

Zustand is used only through `@biugle/biu-store`, split into preference, auth, menu and session stores. Favorites and recent items use scoped localStorage; Tabs and preferences use scoped sessionStorage. `@biugle/biu-router` keeps the complete menu Code chain as the stable identity and URL. Repeated leaf Codes must use `navigateByKey`.

Bridge host context contains locale, theme, timezone, direction, environment, portal Code and redacted identity. Callers must keep tokens, cookies, passwords and session IDs out of Bridge payloads and generated frontend code; arbitrary event payloads are not automatically redacted. Cross-window messages require an exact allowed Origin and sender-window validation.

## Engineering quality

The root workspace and generated projects include TypeScript, ESLint, Prettier, EditorConfig and Husky/lint-staged. Knip audits public packages; Changesets manages versions and GitHub Actions runs the quality gates. Demo apps are private acceptance projects, not published packages.

Sidebar presentation uses one shared LayoutFrame: the collapse/expand control stays at the top and centered on the sidebar/content seam when expanded or collapsed to the 60px icon rail. It shows only the expand icon in the collapsed rail. Menu settings remain in the footer in both states; expanded navigation additionally shows hide, favorites, recent pages and optional search. Fully hidden navigation restores through the same top control outside the inert sidebar, with a 2px logical-start gap from the viewport edge. Public controlled overrides and locking remain supported.
