# 磁盘作品库设计

## 意图

作品现在存在浏览器 `localStorage`（`sprout-storybook.books.v1`）里，换浏览器、清站点数据、换端口都会丢，容量也只有约 5MB。作品是孩子做出来的东西，应该像普通文件一样落在自己的磁盘上。改完后：

- 在 DSH 内嵌面板或独立地址 `/sprout-storybook/` 打开时，作品读写都落在 DSH Host 的磁盘上。
- 直接 `pnpm dev` 访问 `http://127.0.0.1:4173/` 时没有 Host 桥，回退现有的 localStorage，不阻断开发。

## 目标

- 作品写到 `$DSH_HOME/storages/sprout-storybook/library.json`，DSH Host 是唯一数据源。
- 首次打开时磁盘没有这个文件：把浏览器里现有作品（含示例书）一次性迁到磁盘。
- 磁盘文件存在但 `books` 为空数组时，尊重“用户删光了”，不再重复迁移。
- 写盘原子化、串行化；前端做防抖；写失败给用户可见提示，不静默丢数据。
- 兼容现有书稿结构（`books` 数组，图片仍是 data URL），不用改书稿数据模型。
- Host API 同时服务同源路由 `/sprout-storybook/api/*` 和独立端口 `47831`。

## 非目标

- 不做多设备同步、云备份。
- 不把图片从 JSON 里拆成独立文件（以后书多了再说）。
- 不迁移 AI 设置到磁盘（自定义接口的 Key 仍留在浏览器 localStorage）。
- 不提供自定义存储目录的界面；需要时用环境变量覆盖。

## 约束

- 现有同源路由和独立端口共用 `host/api.js` 里的 `handleApi`，新接口加在 `route` 里即可。
- CORS `access-control-allow-methods` 目前只有 `GET, POST, OPTIONS`，要加 `PUT`。
- 书库可能包含多本带图的绘本，请求体上限不能沿用 `/api/chat` 的 120KB；单设 64MB 上限。
- `storage.js` 与 `ai.js` 有依赖关系（`ai.js` 依赖 `storage.js` 的 `isRemoteAIReady`），不能在 `storage.js` 里反向 import `ai.js` 造成循环；桥地址单独放一个小模块或就地实现。
- 只在页面存在 `window.__SPROUT_HOST_LIBRARY__ === true`（由 `build-dsh.mjs` 注入的 DSH 构建产物）时才尝试 Host 存储；`index.html` 在 `pnpm dev` 下也会注入 `window.__SPROUT_DSH_API__`，所以不能拿它当判断依据。`pnpm dev` 与 E2E 脚本继续走 localStorage，避免误写入真实磁盘库。

## 方案

### A. Host 落盘 + 前端切换（选用）

Host 新增 `GET/PUT /api/library`，把整个作品库读写到 `DSH_HOME` 下的 JSON 文件；前端在启动时探测并决定后端（host/local），之后保存走对应后端。

优点：实现直接、文件可备份可手查、容量不再受浏览器配额限制；独立开发模式自然回退。缺点：每次保存重写整个 JSON（图片多时文件较大），前端要处理异步初始化和迁移；可在后续把图片拆文件解决。

### B. 使用 DSH 的 storage 服务

更贴近 DSH 内部约定，但只在 DSH 进程里可用，接口需要额外学习，文件也不好直接备份查看。

### C. IndexedDB

能解决容量，但仍由浏览器管理，清站点数据依然会丢，不符合“存到自己磁盘上”的诉求。

## 设计

### 磁盘布局

- 目录：`$SPROUT_LIBRARY_DIR`（可选覆盖）→ 否则 `$DSH_HOME/storages/sprout-storybook/` → 否则 `~/.dsh/storages/sprout-storybook/`。
- 文件：`library.json`，格式 `{ "version": 1, "updatedAt": "<ISO>", "books": [...] }`。
- 写入：序列化当前写入，先写 `library.json.tmp` 再 rename 覆盖；目录不存在时自动创建。读文件失败或 JSON 损坏时返回明确错误，不用空库覆盖坏文件。

### Host API（`dsh-sprout-storybook/host/`）

- 新增 `host/library.js`：`libraryDir()`、`libraryPath()`、`loadLibrary()`、`saveLibrary(books)`。
- `GET /api/library` → `{ ok: true, exists, books }`；文件不存在时 `exists: false, books: []`；坏文件返回 500 错误信息。
- `PUT /api/library`，body `{ books: [...] }`：校验是数组、每项有字符串 `id` 和数组 `pages`；成功返回 `{ ok: true, count, bytes }`。请求体上限 64MB。
- `route` 的 CORS 方法加 `PUT`。现有 `unauthorized` 检查继续由 `index.js` 统一做。

### 前端（`storybook-studio/src/`）

- `lib/bridge.js`（新）：导出 `dshApiBase()`（读 `window.__SPROUT_DSH_API__`，回退 `http://127.0.0.1:47831`）与 `hasHostBridge()`（检查 `window.__SPROUT_HOST_LIBRARY__ === true`）。`ai.js` 复用 `dshApiBase`。
- `lib/storage.js`：
  - 保留 `loadBooks()` / `saveBooks()` 作为 localStorage 路径，抽出 `normalizeBooks()` 供 host 数据复用。
  - 新增 `fetchHostBooks()`（上限约 2 秒超时，返回 `{ ok, books, exists, error }`；没有 `hasHostBridge()` 时直接 `ok: false`）和 `saveHostBooks(books)`（PUT，返回 `{ ok }` 或抛错）。
- `App.jsx`：
  - 首屏仍用 `loadBooks()` 立即渲染、也作为回退；新增 `backend`（`'local' | 'host' | null`）与就绪标记。
  - 挂载时：有 Host 桥 → `GET /api/library`：
    - 成功且 `exists: true`：`setBooks(normalizeBooks(books))`，`backend = 'host'`。
    - 成功且 `exists: false`：把当前本地书库 `PUT` 上去作为迁移（含示例书）；成功则 `backend = 'host'`，失败则回退 local 并提示。
    - 失败：`backend = 'local'`。
  - 没有 Host 桥：直接 `backend = 'local'`。
  - 保存 effect：`backend === 'host'` 时 350ms 防抖后 `saveHostBooks(books)`，失败用 toast 提示“保存到磁盘失败”；local 时保持 `saveBooks(books)`。就绪前不写，避免把本地旧数据覆盖到磁盘。
  - host 模式下不再写 localStorage；迁移后保留原 localStorage 数据作为只读备份。

### 环境变量（写进 README）

- `SPROUT_LIBRARY_DIR`：覆盖作品库目录。
- `DSH_HOME`：DSH 数据根目录。

## 验收

- DSH 面板里新建/编辑/删除作品，刷新后仍在；重启 DSH 后仍在；磁盘上出现 `library.json` 且内容正确。
- 首次打开：原有 localStorage 作品自动出现在磁盘版本里，不丢书。
- 磁盘已有书库时以磁盘为准，不被浏览器旧数据覆盖。
- `pnpm dev` 下作品仍存 localStorage，功能不受影响。
- 坏文件、写失败、Host 不可达时有明确错误提示或安全回退，不静默清空作品。
- 单元测试覆盖 host library 模块的读写/缺失/损坏/校验/原子写，以及前端 Host 可用性判断与迁移逻辑（可行范围内）。
- 构建产物 `dsh-sprout-storybook/app.html`、`client.js` 已重新生成。
