# DoodleWorkbench · 小芽绘本工坊

把孩子的一句话，变成一本可以翻阅、可以导出、可以上架的 AI 绘本。

这个仓库包含两个部分：

- `storybook-studio/`：React + Vite 的单页创作台，负责故事、画风、分镜、AI 插画、阅读器和导出。
- `dsh-sprout-storybook/`：DeepSeek Harness（DSH）插件。它把创作台嵌进 DSH 侧边栏，并提供本地 Host 桥，负责 DSH 模型目录、文字模型调用和百炼文生图。

## 现在能做什么

1. 输入孩子的一个念头，DSH 当前文字模型把它扩写成 6–12 页故事；没有模型时自动回退到离线故事引擎。
   年龄档位（3–5 / 5–7 / 7–10）会真正参与写作：决定默认页数（6 / 8 / 10 页）、每页字数上限与句数、句式节奏、推荐画风与插图复杂度；创建时也可手动选择 6–12 页。
2. 从 12 种绘本气质里挑画风，编辑每一页文字、场景、光线和画面描述。
3. **成品尺寸可选**：默认绘本 4:5（148×185mm）、A5、B5、A4 竖版、方形、A4 横版，也可以自定义宽高。尺寸同时决定插画比例、阅读版式和 PDF 打印页面；改比例会提示清空已有插画并按新尺寸重画。
4. **用真正的 AI 文生图绘制封面 + 每页插画**，不是预设 SVG；先出角色设定图，封面与每一页都以它为参考锁定同一张脸，封面可单独重画。
   - 默认模型：`qwen-image-3.0-pro`（绘画感、纸张质感）。
   - 可选：`wan2.7-image`（更清楚的线稿感）。
   - 先生成一张角色设定图，再以它为参考画每一页，尽量锁定同一张脸、同一套衣服。
5. 进度、停止、单页重画、只补缺失页、只重画封面；文字可选「画面下方」或「画进对话气泡」（气泡模式把每页对白用手写体画进画面）；生成结果按成品尺寸保存在本机。
6. 3D 翻页阅读、朗读、全屏、PDF / 电子书 / JSON 导出、上架与下架。

> 首页的《小蜗牛去看日出》是完整的内置 demo：封面和 8 页内页都已经用 AI 画好，可以直接翻开、朗读和导出。

## 海报 / 社交平台素材

用于小红书和 X 产品介绍的四张海报（原图在 `marketing/posters/`，发布文案见 [`marketing/copy.md`](marketing/copy.md)，提示词与重生成脚本见 `marketing/posters.json`、`marketing/generate-posters.mjs`）。

<table>
  <tr>
    <td align="center" width="50%">
      <img src="marketing/posters/01-xiaohongshu-cover.png" alt="小红书封面：小芽绘本工坊 — 一句话，长成一本绘本" width="420"><br>
      <sub>小红书封面 · Olly Moss 负空间 Mondo 风 · 1080×1440</sub>
    </td>
    <td align="center" width="50%">
      <img src="marketing/posters/02-xiaohongshu-five-steps.png" alt="小红书内页：五步，长出一本书 — 灵感、故事、画风、分镜、成书" width="420"><br>
      <sub>五步创作流程 · Saul Bass 几何风 · 1080×1440</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="marketing/posters/03-xiaohongshu-twelve-styles.png" alt="小红书内页：12 种画风，同一个主角" width="420"><br>
      <sub>十二种画风样张 · 1080×1440</sub>
    </td>
    <td align="center" width="50%">
      <img src="marketing/posters/04-x-launch-poster.png" alt="X 主图：一句话，变成一本真正的绘本" width="560"><br>
      <sub>X 发布主图 · Kilian Eng 复古未来风 · 1600×900</sub>
    </td>
  </tr>
</table>

## 目录

```text
.
├─ storybook-studio/          # Web 创作台
│  ├─ src/components/         # 首页、创作台、阅读器、设置、尺寸选择
│  ├─ src/data/sizes.js       # 成品尺寸预设、自定义校验、生成像素计算
│  ├─ src/lib/storage.js      # 作品库读写（Host 磁盘 / localStorage 回退）
│  ├─ src/lib/imageEngine.js  # 文生图请求、角色参考图、压缩
│  ├─ src/lib/ai.js           # DSH 文字模型桥
│  ├─ scripts/build-dsh.mjs   # 生成 DSH 用的单文件 app.html + client.js
│  └─ docs/superpowers/specs/ # 设计文档
└─ dsh-sprout-storybook/      # DSH 插件
   ├─ index.js                # 侧边栏 / 主面板 / Host 路由
   ├─ host/api.js             # 本地 47831 端口桥（CORS 限定来源）
   ├─ host/library.js         # 作品库落盘（$DSH_HOME/storages/sprout-storybook）
   ├─ host/llm.js             # DSH 模型目录与文字调用
   ├─ host/images.js          # 百炼 Qwen-Image / Wan 文生图
   └─ app.html                # 由 build-dsh.mjs 生成，勿手改
```

## 本地运行

```bash
cd storybook-studio
pnpm install
pnpm dev
```

打开 `http://127.0.0.1:4173/`。
直接这样跑时没有 Host 桥，作品保存在浏览器 localStorage；放进 DSH（面板或 `/sprout-storybook/`）后改用磁盘作品库。

构建与测试：

```bash
pnpm test
pnpm build
node scripts/build-dsh.mjs
```

`build-dsh.mjs` 会重新生成 `dsh-sprout-storybook/app.html` 与 `client.js`。

## DSH 集成

插件已经在 DSH 中注册为侧边栏入口“小芽绘本”，主面板 key 为 `sprout-storybook`。

安装本地 bundle 后，Host 会启动 `http://127.0.0.1:47831`：

- `GET /api/models`：DSH 当前文字模型目录（和聊天输入框同一套 provider/model）。
- `POST /api/chat`：用 DSH 当前模型扩写故事。
- `GET /api/image/models`：可用的百炼图片模型。
- `POST /api/image`：文生图，支持 `referenceImage` 锁定角色。
- `GET /api/library`、`PUT /api/library`：读写磁盘作品库。

浏览器端通过 `window.__SPROUT_DSH_API__` 找到这个桥；嵌入 DSH 时，第一次打开会自动选择 DSH 默认文字模型。

### 作品存在哪

- DSH 面板和独立地址 `/sprout-storybook/`：作品写到 `$DSH_HOME/storages/sprout-storybook/library.json`（也可用 `SPROUT_LIBRARY_DIR` 指定目录）。
- 首次打开且磁盘上还没有 `library.json` 时，会把浏览器 localStorage 里已有的作品（含示例书）自动迁到磁盘。
- 磁盘读取失败会明确报错并可重试，不会改动磁盘文件；写盘失败会把书稿暂存浏览器、提示用户并自动重试。
- 直接 `pnpm dev`（4173）或现有 E2E 脚本：仍用 localStorage。

### 图片生成需要什么

- DSH 凭据里要有 `BAILIAN_API_KEY`。
- 默认使用百炼原生接口：
  `https://token-plan.cn-beijing.maas.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation`
  可用环境变量 `SPROUT_IMAGE_BASE_URL` 覆盖。
- 每本完整书会生成：
  - 1 张内部角色设定图（不展示，作为参考图）；
  - 1 张封面；
  - 与故事页数相同的内页（6–12 张）。
- **图片生成会按百炼的图片生成计费**。生成前请确认账号额度。
- 图片按成品尺寸计算：目标 300dpi，单边最高 2048px（Host / 百炼上限），宽高取 16 的倍数。默认 4:5 开本约 1632×2048px（约 280dpi），A4 竖版约 1456×2048px（约 175dpi）。
- 生成结果裁成成品比例后以 JPEG 随书稿保存（DSH 下在磁盘作品库 JSON 里，`pnpm dev` 下在 localStorage）；不会上传到第三方存储。高分辨率图片建议在 DSH 磁盘作品库下使用。

## 设计原则

- 画风页用 12 张随插件内置的真实 AI 示意图（`assets/styles/`，同源路由 `/sprout-storybook/asset/*` 提供），不再用程序化 SVG 充当风格示意。
- 模型列表以 DSH 为准，不在插件里维护一份假的模型清单。
- 文字和图片都可以重试；失败时保留已经画好的页，不会把整本书清空。
- 所有密钥留在 DSH / 本机，浏览器端不保存百炼 Key。

## 已知边界

- 角色一致性是“参考图 + 提示词”的尽力锁定，不是训练级 LoRA；极端姿势或换装仍可能漂移。
- 文生图需要联网和百炼额度；没有 Key 时页面会明确提示，不会回退成假插画。
- 每本书的图片总数为「内页数 + 2」，通常需要 2–3 分钟，取决于页数与百炼队列。
- 磁盘作品库只在本机这台电脑上，不做多设备同步；需要搬走时用「数据备份」导出 JSON。
