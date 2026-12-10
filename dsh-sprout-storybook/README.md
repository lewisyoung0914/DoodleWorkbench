# dsh-sprout-storybook

把小芽绘本工坊接进 DeepSeek Harness 的侧栏。

- 侧栏入口：**小芽绘本**
- 主面板：内嵌完整的绘本工作台，不离开 DSH
- 独立地址：`/sprout-storybook/`
- 本地 Host 桥：`http://127.0.0.1:47831`
  - `/api/models`、`/api/chat`：DSH 文字模型目录与调用
  - `/api/image/models`、`/api/image`：百炼 Qwen-Image / Wan 文生图

## 开发

工作台源码在仓库的 `storybook-studio/`。生成单文件应用与 DSH 客户端：

```bash
cd storybook-studio
node scripts/build-dsh.mjs
```

脚本会生成：

- `dsh-sprout-storybook/app.html`：可独立打开的单文件应用
- `dsh-sprout-storybook/client.js`：内嵌同一份应用、注册侧栏与主面板

安装本目录为 DSH bundle 后，重启或等待 HMR 生效。

## 图片生成

Host 通过 `ctx.credentials.resolve('BAILIAN_API_KEY')` 取百炼 Key，默认调用
`qwen-image-3.0-pro`。每本完整书生成 1 张角色设定图 + 1 张封面 + 8 张内页；
图片生成会按百炼的图片计费。

没有 Key 时 `/api/image/models` 会返回 `ready:false`，工作台会明确提示，
不会回退成程序化 SVG 假插画。

## 限制

- 内嵌页面使用独立视觉语言，不继承 DSH 的明暗主题。
- PDF 导出依赖浏览器打印窗口；在 DSH 内嵌页中如被拦截，可从独立地址打开。
- 角色一致性靠参考图 + 提示词尽力锁定，不是训练级 LoRA。
- 图片压缩后保存在浏览器 localStorage；没有服务端图库。
