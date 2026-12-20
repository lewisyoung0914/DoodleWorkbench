# 小芽绘本工坊 · Sprout Storybook Studio

把孩子的一句念头，变成一本可以翻阅、朗读、导出和管理的图画书。

## 现在能做什么

- **灵感扩写**：输入一句话、孩子年龄和小作者，生成 6–12 页中文故事（3–5 岁默认 6 页、5–7 岁默认 8 页、7–10 岁默认 10 页，创建时可手选）。离线引擎覆盖勇气、光与分享、友谊、回家、飞翔、出发、想象等故事线。
- **十二种画风**：晨光水彩、蜡笔童画、剪纸剧场、柔光厚涂、黏土世界、星夜梦境、彩铅手记、纸片拼贴、水墨留白、青花瓷、年画福气、皮影灯下。系统会按故事气质给出推荐，画风卡片使用内置的 12 张 AI 示意图。
- **分镜编辑**：拖动排序、改写文字、改画面描述、单页重绘、增删页面。
- **AI 文生图**：通过 DSH 插件的 Host 桥调用百炼，先生成角色设定图，再以它为参考逐页绘制封面和内页；支持单页重画、只补缺失页、重画封面，没有 Key 时明确提示，不回退成假插画。
- **真实翻页**：桌面端双页跨页 + turn.js 折页；手机端单页阅读；支持鼠标/触摸拖拽翻页、键盘翻页、浏览器朗读、全屏。
- **作品管理**：书架筛选、搜索、上架 / 下架、删除、继续编辑。
- **导出**：PDF（浏览器打印）、独立 HTML 电子书、JSON 数据备份。
- **AI 增强写作（可选）**：可直接使用 DSH 当前模型，也可接任何 OpenAI 兼容的 `/chat/completions` 接口；失败自动回退离线引擎。
- **本地优先**：在 DSH 里作品落盘到 `$DSH_HOME/storages/sprout-storybook/library.json`，直接 `pnpm dev` 时回退当前浏览器 localStorage；使用 AI 时故事文本/画面提示词会发往对应模型服务，密钥留在 DSH 或本机浏览器。

## 启动

```bash
pnpm install
pnpm dev
```

打开终端提示的地址（默认 `http://127.0.0.1:4173`）。

生产构建：

```bash
pnpm build
pnpm preview
```

## 使用流程

1. 在首页写下一句话，可选填小作者和年龄。
2. 小芽生成故事后，在「故事」里读一遍、改一改。
3. 在「画风」里选一种最像这个故事的气质。
4. 在「分镜」里调整顺序、画面和文字。
5. 在「成书」里翻开阅读，或放到书架、导出。

## AI 接口

点击右上角的引擎标签打开设置，有三种模式：

- **小芽离线引擎**：不联网，使用内置故事引擎，插画仍需百炼文生图。
- **DSH 当前模型**：模型目录来自 DSH，和聊天输入框使用同一套 provider/model，由 Host 转发，不需要在浏览器填 Key。
- **自定义接口**：填写接口地址（例如 `https://api.openai.com/v1`）、模型名和 API Key。接口需要支持 `POST {baseUrl}/chat/completions`；浏览器直连如果遇到跨域限制，可填写本地代理地址。密钥保存在 `localStorage`，仅在当前浏览器里。

AI 文生图由 DSH 插件读取 `BAILIAN_API_KEY` 后调用百炼，浏览器端不保存百炼 Key。

## 数据与导出

- 通过 DSH 插件打开（面板或 `/sprout-storybook/`）：作品写到 Host 磁盘 `$DSH_HOME/storages/sprout-storybook/library.json`（`SPROUT_LIBRARY_DIR` 可覆盖目录）；首次打开会把浏览器已有的作品迁过去。
- 直接 `pnpm dev`（4173）或没有 Host 桥时：作品保存在 `localStorage` 的 `sprout-storybook.books.v1`。
- 磁盘读取失败会明确报错并可重试，不改动磁盘文件；写盘失败会暂存浏览器、提示用户并自动重试（重开时自动补写到磁盘）。AI 设置（含自定义接口 Key）仍只保存在 localStorage。
- 首次打开会放一本完整示例书《小蜗牛去看日出》，封面和 8 页内页都带 AI 插画，可以删除。
- 成品尺寸可选（绘本 4:5 / A5 / B5 / A4 / 方形 / A4 横版 / 自定义宽高），尺寸同时决定插画比例、阅读版式与 PDF 页面；插画按尺寸 300dpi 换算（单边最高 2048px），裁成成品比例后以 JPEG 随书稿保存（DSH 下在磁盘 JSON，`pnpm dev` 下在 localStorage）。
- 「导出 PDF」会打开打印窗口，在目标打印机里选择「另存为 PDF」。
- 「电子书」导出为单个 HTML 文件，插画内联，双击即可阅读。
- 「数据备份」导出 JSON，包含完整文字、分镜和画风信息。

## 开发与验证

```bash
pnpm test          # 故事引擎、场景解析、导出 HTML 等单元测试
pnpm build         # 生产构建
node scripts/build-dsh.mjs   # 重新生成 DSH 插件用的 app.html 和 client.js
pnpm verify        # 桌面端/移动端端到端截图与流程验证（需先启动 pnpm dev）
pnpm verify:storage  # 用模拟 Host 验证磁盘作品库（迁移/磁盘优先/空库/读取失败回退，需先启动 pnpm dev）
```

浏览器验证脚本使用本机 Chrome（`C:\Program Files\Google\Chrome\Application\chrome.exe`）和 `playwright-core`，截图输出到 `.artifacts/`。

## 结构

```text
src/
  components/         页面、分镜、阅读器、设置、书架
  data/styles.js      十二套画风与配色
  data/demo.js        示例绘本《小蜗牛去看日出》
  lib/storyEngine.js  离线故事引擎
  lib/ai.js           DSH 文字模型桥与自定义接口调用
  lib/bridge.js       Host 桥地址与 host 存储标记
  lib/imageEngine.js  文生图请求、角色参考图、压缩
  lib/illustration.js 旧的确定性 SVG 生成器（已不用于成书）
  lib/exportBook.js   PDF / HTML / JSON 导出
  lib/storage.js      本地存储与 AI 设置
  styles/             分模块样式
tests/                Vitest 单元测试
scripts/              build-dsh 与 Playwright 端到端验证
```

## 设计取舍

- **插画由百炼文生图生成**：不再是预设 SVG 拼图；旧 SVG 生成器保留在仓库中仅作历史代码。
- **作品落盘而不是只留在浏览器**：DSH 下由插件 Host 写到 `DSH_HOME/storages/sprout-storybook/library.json`，文件可手动备份；没有 Host 的 `pnpm dev` 自动回退 localStorage。
- **故事引擎优先保证可用**：常见儿童故事主题有专门故事线；任意灵感会走通用想象线。需要更自由的文字时再切换 DSH 模型或自定义接口。
- **导出优先“拿得走”**：独立 HTML 和 PDF 都不依赖本应用；JSON 保留继续编辑的可能。
