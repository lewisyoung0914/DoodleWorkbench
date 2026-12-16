# 磁盘作品库 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把作品库从浏览器 localStorage 改为 DSH Host 磁盘持久化（`$DSH_HOME/storages/sprout-storybook/library.json`），保留无 Host 时的 localStorage 回退，并自动迁移浏览器里已有的作品。

**Architecture:** Host 侧新增一个独立的作品库文件模块和 `GET/PUT /api/library` 路由；前端通过新的桥地址/存储helpers 选择 `host` 或 `local` 后端，启动时一次性迁移，host 模式下防抖保存并提示失败。`pnpm dev` 因没有 `window.__SPROUT_HOST_LIBRARY__` 继续走 localStorage。

**Tech Stack:** Node ESM、`node:fs/promises`、现有 `host/api.js` HTTP 路由、React 19 state/effect、Vitest、Playwright（端到端脚本）。

**Spec:** `storybook-studio/docs/superpowers/specs/2026-12-16-disk-library-design.md`

## Global Constraints

- 磁盘目录优先 `process.env.SPROUT_LIBRARY_DIR`，否则 `path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'storages', 'sprout-storybook')`。
- 文件固定为 `library.json`，格式 `{ version: 1, updatedAt, books }`；写入先写 `library.json.tmp` 再 rename。
- API：`GET /api/library` → `{ ok: true, exists, books }`；`PUT /api/library` body `{ books }` → `{ ok: true, count, bytes }`；PUT 请求体上限 64MB。
- 只在 `window.__SPROUT_HOST_LIBRARY__ === true`（由 `build-dsh.mjs` 注入，`file://` 为 false）时启用 host 存储；测试/E2E 环境不要触碰真实 `~/.dsh` 数据。
- 保存失败要提示，不能静默；坏文件不能当空库覆盖。
- 不迁移 AI 设置，不改书稿数据结构。

## Review Focus

- 首次打开（磁盘文件不存在）：必须把当前本地书库（含示例书）迁上去，而不是显示空库。
- 磁盘文件存在且 `books: []`：用户可能删光了书，不能把 localStorage 旧书再迁回来。
- 磁盘文件损坏或写盘失败：必须报错并保留原文件，不能静默清空或覆盖。
- 连续快速保存：后发起的写入必须是最终落盘内容，不能被较早写入覆盖。
- 超大批次保存（>64MB）：PUT 返回 413 或明确错误，不导致 Host 崩溃。
- 直接 `pnpm dev` / 现有 `pnpm verify`：仍只读写 localStorage，不请求任何 Host 接口。

---

### Task 1: Host 作品库文件模块

**Files:**
- Create: `dsh-sprout-storybook/host/library.js`
- Create test: `storybook-studio/tests/hostLibrary.test.js`

**Interfaces:**
- Produces:
  - `libraryDir(): string`
  - `libraryPath(): string`
  - `loadLibrary(): Promise<{ exists: boolean, books: any[] }>`
  - `saveLibrary(books: any[]): Promise<{ count: number, bytes: number }>`
  - 格式校验错误为 `Error` 且带 `status = 400`；文件损坏错误 `status = 500`。

- [x] **Step 1: 写失败测试** `storybook-studio/tests/hostLibrary.test.js`

  用 `mkdtemp(path.join(os.tmpdir(), 'sprout-library-'))` 创建临时目录，`process.env.SPROUT_LIBRARY_DIR` 指过去，`afterEach` 清理。测试：
  - 文件不存在时 `loadLibrary()` 返回 `{ exists: false, books: [] }`；
  - `saveLibrary([{ id: 'book-1', pages: [] }])` 后 `loadLibrary()` 返回 `exists: true` 且书稿一致，`libraryPath()` 文件名是 `library.json`，JSON 顶层有 `version: 1`；
  - 非数组 / 缺 `id` / `pages` 不是数组时 `saveLibrary` 抛 `status === 400`；
  - 写入非法 JSON 到 `library.json` 后 `loadLibrary` 抛错（`status === 500`），文件内容保持不变；
  - 连续调用两次 `saveLibrary`（第一次 `[{id:'a',pages:[]}]`，第二次 `[{id:'b',pages:[]}]`）不 await 第一次，最终文件里是 `b`；且不存在残留的 `library.json.tmp`。

- [x] **Step 2: 跑测试确认失败** — `pnpm test -- tests/hostLibrary.test.js`（Expected: 模块不存在 / FAIL）。

- [x] **Step 3: 实现** `dsh-sprout-storybook/host/library.js`

  `libraryDir()` 按 Global Constraints；`saveLibrary` 先同步校验并 `JSON.stringify`，再通过模块级 Promise 链串行化 `mkdir → writeFile(tmp) → rename`，失败时清理 tmp。`loadLibrary` 区分 ENOENT 与其它错误，解析后校验 `books` 为数组。

- [x] **Step 4: 跑测试通过** — `pnpm test -- tests/hostLibrary.test.js`（Expected: PASS）。

- [x] **Step 5: 提交** — `git add dsh-sprout-storybook/host/library.js storybook-studio/tests/hostLibrary.test.js && git commit -m "feat: persist storybook library to disk"`。

---

### Task 2: Host API 路由与 CORS

**Files:**
- Modify: `dsh-sprout-storybook/host/api.js`
- Create test: `storybook-studio/tests/hostApiLibrary.test.js`

**Interfaces:**
- Consumes: Task 1 的 `loadLibrary` / `saveLibrary`。
- Produces: `GET /api/library`、`PUT /api/library`；`access-control-allow-methods` 含 `PUT`。

- [x] **Step 1: 写失败测试** `storybook-studio/tests/hostApiLibrary.test.js`

  在测试里用 `http.createServer((req, res) => handleApi({}, req, res))` 起随机端口服务器（`SPROUT_LIBRARY_DIR` 指向临时目录），`fetch` 调用：
  - `GET /api/library` 初始返回 `{ ok: true, exists: false, books: [] }`；
  - `PUT /api/library` 发 `{ books: [{ id: 'book-1', pages: [] }] }` 返回 `ok: true` 且 `count === 1`；随后 GET 能读回；
  - PUT 非数组 `books` 返回 400 且 `ok: false`；
  - 带 `Origin: http://127.0.0.1:4173` 的响应头 `access-control-allow-methods` 包含 `PUT`；
  - `server.close()` 在 `afterEach` 里等待关闭。

- [x] **Step 2: 跑测试确认失败** — `pnpm test -- tests/hostApiLibrary.test.js`（Expected: 404 / FAIL）。

- [x] **Step 3: 实现**

  `api.js` 引入 `loadLibrary, saveLibrary`；`setCors` 的 methods 改为 `GET, POST, PUT, OPTIONS`；`route` 在 `/api/image/models` 前后加两个分支：
  - GET：`loadLibrary()` 成功返回 `{ ok: true, ...result }`，失败 `status = error.status || 500` 且 JSON 错误信息；
  - PUT：`readBody(req, 64 * 1024 * 1024)`，JSON 解析失败返回 400“请求不是有效的 JSON”，`saveLibrary(body.books)` 成功后返回 `{ ok: true, ...result }`；错误用 `error.status || 500`。

- [x] **Step 4: 跑测试通过** — `pnpm test -- tests/hostApiLibrary.test.js`（Expected: PASS）。

- [x] **Step 5: 提交** — `git commit -am "feat: add library API to the DSH host bridge"`。

---

### Task 3: 前端桥地址与存储 helpers

**Files:**
- Create: `storybook-studio/src/lib/bridge.js`
- Modify: `storybook-studio/src/lib/ai.js`（移除本地 `dshApiBase`/`DSH_API_FALLBACK`，改从 `bridge.js` 导入并继续 re-export `dshApiBase`，`imageEngine.js` 无需改）
- Modify: `storybook-studio/src/lib/storage.js`
- Create test: `storybook-studio/tests/hostStorage.test.js`

**Interfaces:**
- `bridge.js` 导出 `dshApiBase(): string`、`hasHostBridge(): boolean`（`typeof window !== 'undefined' && Boolean(window.__SPROUT_DSH_API__)`）。
- `storage.js` 增加：
  - `normalizeBooks(books): Array`（过滤无效项、`migrateDemoBook`、`normalizeBook`；`loadBooks` 复用它）
  - `fetchHostBooks(): Promise<{ ok: boolean, exists: boolean, books: Array, error: string | null }>`（无桥直接 `ok:false`；2 秒超时；成功时 `books` 已经过 `normalizeBooks`）
  - `saveHostBooks(books): Promise<{ ok: true, count: number, bytes: number }>`（无桥或响应失败时 throw）

- [x] **Step 1: 写失败测试** `storybook-studio/tests/hostStorage.test.js`

  用 `vi.stubGlobal('window', { __SPROUT_DSH_API__: 'http://host.test/sprout-storybook' })` 与 `vi.stubGlobal('fetch', ...)`，`afterEach` 用 `vi.unstubAllGlobals()`：
  - 没有 `window`/无 `__SPROUT_DSH_API__` 时 `fetchHostBooks()` 返回 `{ ok: false }` 且不调用 fetch；`saveHostBooks` rejects；
  - 有桥时 `fetchHostBooks` 请求 `${base}/api/library`，返回 `exists: true` 且过滤掉无效书稿；
  - 服务端 `{ ok: false, error: 'x' }` 或 HTTP 500 时 `fetchHostBooks` 返回 `ok: false` 并带 error；`saveHostBooks` rejects；
  - `saveHostBooks` 用 `PUT`、JSON body `{ books }` 发到 `${base}/api/library`；
  - `normalizeBooks([null, { id: 'x', pages: [] }])` 只留下带 id/pages 的书。

- [x] **Step 2: 跑测试确认失败** — `pnpm test -- tests/hostStorage.test.js`（Expected: FAIL）。

- [x] **Step 3: 实现** `bridge.js`、`storage.js` 改动；在 `storage.js` 里 `import { dshApiBase, hasHostBridge } from './bridge.js'`（避免与 `ai.js` 循环依赖）。

- [x] **Step 4: 跑测试通过** — `pnpm test -- tests/hostStorage.test.js`（Expected: PASS）。

- [x] **Step 5: 提交** — `git add storybook-studio/src/lib/bridge.js storybook-studio/src/lib/ai.js storybook-studio/src/lib/storage.js storybook-studio/tests/hostStorage.test.js && git commit -m "feat: add host library client helpers"`。

---

### Task 4: App 接入 host 后端、迁移与防抖保存

**Files:**
- Modify: `storybook-studio/src/App.jsx`
- Create: `storybook-studio/scripts/verify-host-storage.mjs`
- Modify: `storybook-studio/package.json`（新增 `"verify:storage": "node scripts/verify-host-storage.mjs"`）

**Interfaces:**
- Consumes: Task 3 的 `fetchHostBooks`、`saveHostBooks`、`normalizeBooks`。
- Produces: 应用启动时决定 `backend = 'host' | 'local'`；host 下 350ms 防抖保存，失败 toast“保存到磁盘失败…”；local 下保持 `saveBooks`。

- [x] **Step 1: 写失败 E2E 脚本** `scripts/verify-host-storage.mjs`

  启动本机 Chrome（复用 `verify.mjs` 的 `chromium.launch` + executablePath 写法），context 里 `addInitScript` 设置 `window.__SPROUT_DSH_API__ = location.origin + '/sprout-storybook'`；用 `page.route('**/sprout-storybook/api/library', handler)` 维护内存 `hostState = { books: null }`：
  - GET 返回 `{ ok: true, exists: hostState.books !== null, books: hostState.books || [] }`；
  - PUT 记录 body 到 `putLog`，更新 `hostState.books = body.books`，返回 `{ ok: true, count: body.books.length, bytes: 0 }`。
  流程断言（用 `node:assert/strict`）：
  1. 打开 `http://127.0.0.1:4173/`，等待首次 PUT（迁移）；断言 PUT 的 books 至少含示例书 id `demo-snail-sunrise`、且第一次 GET 返回的是 `exists:false`；
  2. 把 `hostState.books` 追加一本克隆自示例书、`id: 'disk-only'`、`title: '磁盘上的书'`、`isDemo: false` 的书；重新打开页面，等待出现文本“磁盘上的书”；
  3. 断言此时 `localStorage['sprout-storybook.books.v1']` 里不包含 `disk-only`（host 模式不写 localStorage，磁盘数据优先）；
  4. 设 `hostState.books = []` 后再重载，等待 800ms，断言之后没有“非空 books”的 PUT（空库不会触发迁移）。
  输出 JSON 结果（GET/PUT 次数、断言通过），失败时非零退出；`finally` 关闭浏览器。

- [x] **Step 2: 跑脚本确认失败** — 启动 dev server 后 `pnpm verify:storage`（Expected: FAIL，尚无 host 存储初始化）。

- [x] **Step 3: 实现 App 改动**

  - `const [backend, setBackend] = useState(null)`，`const booksRef = useRef(books); booksRef.current = books`。
  - 初始化 effect（只跑一次）：`fetchHostBooks()` →
    - `!result.ok` → `setBackend('local')`；
    - `result.exists` → `setBooks(result.books)`、`setBackend('host')`；
    - 否则尝试 `await saveHostBooks(booksRef.current)`：成功 `setBackend('host')`，失败 `setBackend('local')` 并 `showToast` 错误提示（“迁移作品到磁盘失败，暂存浏览器…”）。
  - 替换原来的 `useEffect(() => saveBooks(books), [books])`：
    - `backend === null` 直接返回；
    - `backend === 'local'` → `saveBooks(books)`；
    - `backend === 'host'` → `setTimeout(..., 350)` 后 `saveHostBooks(books)`，catch 里 `showToast({ message: '保存到磁盘失败：' + error.message, tone: 'error', duration: 5000 })`；effect 清理时 `clearTimeout`。
  - 调整 hooks 顺序使 `showToast` 在这些 effect 之前定义（合法且稳定）。

- [x] **Step 4: 跑脚本通过** — 等 dev server 就绪后 `pnpm verify:storage`（Expected: 全部断言通过）。

- [x] **Step 5: 跑回归** — `pnpm verify`（Expected: 原有 localStorage 流程仍通过）并 `pnpm test`（Expected: 全绿）。

- [x] **Step 6: 提交** — `git add ... && git commit -m "feat: store storybook library on disk through DSH host"`。

---

### Task 5: 重新构建、更新文档、整体验证

**Files:**
- Regenerate: `dsh-sprout-storybook/app.html`、`dsh-sprout-storybook/client.js`（`node scripts/build-dsh.mjs`）
- Modify: `README.md`、`storybook-studio/README.md`、`dsh-sprout-storybook/README.md`、`dsh-sprout-storybook/docs/DETAIL.md`
- Modify: `storybook-studio/docs/design.md`（存储一节）

- [x] **Step 1: 构建** — `cd storybook-studio && node scripts/build-dsh.mjs`，确认输出 `built app.html ... and client.js`。
- [x] **Step 2: 文档** — 写明：作品在 DSH 内嵌/独立 `/sprout-storybook/` 下落盘到 `$DSH_HOME/storages/sprout-storybook/library.json`，可用 `SPROUT_LIBRARY_DIR` 覆盖；首次自动迁移 localStorage 旧作品；`pnpm dev`（4173，无桥）仍用 localStorage；`pnpm verify:storage` 验证磁盘路径；补充 API 两个接口。
- [x] **Step 3: 全量验证** — `pnpm test`、`node scripts/build-dsh.mjs`、启动 dev 后 `pnpm verify` 与 `pnpm verify:storage`；确认 `dsh-sprout-storybook/host/library.js` 语法可被 Node 加载（`node --check`）。
- [x] **Step 4: 提交** — `git add ... && git commit -m "build: refresh DSH bundle and document disk library"`。
