# dsh-sprout-storybook

把小芽绘本工坊接进 DeepSeek Harness 的侧栏。

- 侧栏入口：**小芽绘本**
- 主面板：内嵌完整的绘本工作台，不离开 DSH
- 独立地址：`/sprout-storybook/`
- 本地 Host 桥：`http://127.0.0.1:47831`
  - `/api/models`、`/api/chat`：DSH 文字模型目录与调用
  - `/api/image/models`、`/api/image`：百炼 Qwen-Image / Wan 文生图
  - `/api/library`（GET/PUT）：作品库落盘到 `$DSH_HOME/storages/sprout-storybook/library.json`

## 开发

工作台源码在仓库的 `storybook-studio/`。生成单文件应用与 DSH 客户端：

```bash
cd storybook-studio
node scripts/build-dsh.mjs
```

脚本会生成：

- `dsh-sprout-storybook/app.html`：可独立打开的单文件应用
- `dsh-sprout-storybook/client.js`：注册侧栏与主面板（用同源 iframe 加载 `/sprout-storybook/`）

安装本目录为 DSH bundle 后，重启或等待 HMR 生效。

## 图片生成

Host 通过 `ctx.credentials.resolve('BAILIAN_API_KEY')` 取百炼 Key，默认调用
`qwen-image-3.0-pro`。每本完整书生成 1 张角色设定图 + 1 张封面 + 与故事页数相同的内页（6–12 张）；
图片生成会按百炼的图片计费。

成品尺寸由创作台传入（`/api/image` 的 `size` 字段，支持 512–2048 单边）：
默认绘本 4:5、A5、B5、A4 竖版、方形、A4 横版或自定义宽高，创作台会按 300dpi
换算并向 Host 请求对应像素尺寸。

没有 Key 时 `/api/image/models` 会返回 `ready:false`，工作台会明确提示，
不会回退成程序化 SVG 假插画。

## 限制

- 内嵌页面使用独立视觉语言，不继承 DSH 的明暗主题。
- PDF 导出依赖浏览器打印窗口；在 DSH 内嵌页中如被拦截，可从独立地址打开。
- 角色一致性靠参考图 + 提示词尽力锁定，不是训练级 LoRA。
- 作品（含按成品尺寸保存的图片）由 Host 写到 `$DSH_HOME/storages/sprout-storybook/library.json`，可用 `SPROUT_LIBRARY_DIR` 覆盖目录；首次打开会把浏览器 localStorage 里已有的作品迁过去。直接 `pnpm dev` 时仍用 localStorage，大尺寸图片可能超出浏览器存储额度。
- 没有服务端图库、不做多设备同步；需要搬走作品时用「数据备份」导出 JSON。
