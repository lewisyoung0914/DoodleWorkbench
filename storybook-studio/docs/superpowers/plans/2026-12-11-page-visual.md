# 分镜画面描述 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** AI 扩写故事时同时返回每页的画面关键词，文生图使用这些动作/表情/视线/道具描述，分镜编辑器可查看和修改。

**Architecture:** 在现有 `text` 之外新增 `page.visual` 字符串；同一个 DSH/兼容模型调用返回两者；`buildPageImagePrompt` 优先使用 `visual`，没有时用结构化场景兜底；编辑器把 `visual` 写回页面。

**Tech Stack:** React 19、Vite 7、Vitest、Qwen-Image via DSH Host bridge.

**Spec:** `storybook-studio/docs/superpowers/specs/2026-12-11-page-visual-design.md`

## Global Constraints

- `visual` 是逗号分隔短词，不写故事句子、书名、对白、页数或解释。
- 正文字数限制仍由年龄档位控制，不因 `visual` 放宽。
- 保持文字模型列表和图片接口不变，不新增 AI 调用。
- 旧书没有 `visual` 时仍能重画。
- 不把整页故事正文拼进图片提示词。

## Review Focus

- AI 返回的 `visual` 缺失、为空或不是字符串：不能报错，使用兜底。
- `visual` 里出现引号、换行、书名或对白：清洗成短词，避免画进图里。
- 旧书只有 `scene.description`：编辑器显示它作为起点，但图片提示词不被整段故事污染。
- 手动改 `visual` 后重画：必须使用新值，而不是缓存的旧 prompt。
- 12 页时 token 是否够：`maxTokens` 提高，但 Host 上限 4096。

---

### Task 1: AI 扩写返回 `text + visual`

**Files:**
- Modify: `storybook-studio/src/lib/ai.js:125-161`
- Test: `storybook-studio/tests/aiVisual.test.js`

**Interfaces:**
- Produces: `normalizeAIPages(book, parsedPages): BookPage[]`
- Produces: `cleanVisual(value): string`

- [ ] **Step 1: Write failing tests**

```js
import { describe, expect, it } from 'vitest'
import { cleanVisual, normalizeAIPages } from '../src/lib/ai.js'

it('maps text and visual from AI pages', () => {
  const book = { pages: [{ id: 'p1', text: '旧文字', scene: { description: '旧描述' } }] }
  const pages = normalizeAIPages(book, [{ text: '新文字', visual: '中景，小满托腮，眼睛睁大' }])
  expect(pages[0].text).toBe('新文字')
  expect(pages[0].visual).toBe('中景，小满托腮，眼睛睁大')
})

it('keeps the old page when visual is missing', () => {
  const page = { id: 'p1', text: '旧文字' }
  expect(normalizeAIPages({ pages: [page] }, [{ text: '新文字' }])[0]).toMatchObject({ text: '新文字' })
  expect(normalizeAIPages({ pages: [page] }, [{ text: '新文字' }])[0].visual).toBeUndefined()
})

it('cleans newlines and quotes from visual', () => {
  expect(cleanVisual('“中景，\n小满托腮”')).toBe('中景，小满托腮')
})
```

- [ ] **Step 2: Run to verify failure**

Run: `pnpm test -- tests/aiVisual.test.js`
Expected: FAIL because exports do not exist.

- [ ] **Step 3: Implement in `ai.js`**

- Add `cleanVisual` (trim, remove quotes/newlines, collapse whitespace, cap 180).
- Add `normalizeAIPages(book, parsedPages)` mapping `text` + `visual`.
- Update prompt JSON example to include `visual` and its ordering rules.
- Pass `{ maxTokens: 3600 }` to `chat`.
- Empty visual does not overwrite an existing `page.visual`.

- [ ] **Step 4: Run tests**

Run: `pnpm test -- tests/aiVisual.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add storybook-studio/src/lib/ai.js storybook-studio/tests/aiVisual.test.js
git commit -m "feat: generate visual direction with AI story pages"
```

### Task 2: Image prompt uses visual or a metadata fallback

**Files:**
- Modify: `storybook-studio/src/lib/imageEngine.js:52-150`
- Test: `storybook-studio/tests/imageEngine.test.js`

**Interfaces:**
- Consumes: `page.visual` from Task 1.
- Produces: `buildPageVisual(book, page): string`
- Produces: `buildPageImagePrompt(book, page, opts)` includes the visual.

- [ ] **Step 1: Add failing assertions**

```js
it('uses the page visual direction in the image prompt', () => {
  const page = { ...DEMO_BOOK.pages[0], visual: '近景，小满蹲下，双手托腮，阿团抬头' }
  expect(buildPageImagePrompt(DEMO_BOOK, page)).toContain('小满蹲下，双手托腮')
})

it('falls back to short scene keywords when visual is missing', () => {
  const page = { ...DEMO_BOOK.pages[0], visual: '' }
  const prompt = buildPageImagePrompt(DEMO_BOOK, page)
  expect(prompt).toContain('小满')
  expect(prompt).toContain('夜晚')
  expect(prompt).not.toContain('小满和小猫阿团抬头看着')
})
```

- [ ] **Step 2: Run to verify failure**

Run: `pnpm test -- tests/imageEngine.test.js`
Expected: FAIL on missing visual.

- [ ] **Step 3: Implement**

- Add `buildPageVisual` using shot, character name, “动作自然，表情…” , companion, props, setting, time, light.
- Add `cleanVisual` local for prompt.
- Insert `visualText` before `settingText` in the prompt.
- Keep the existing full-bleed phrases and negative words.

- [ ] **Step 4: Run tests**

Run: `pnpm test -- tests/imageEngine.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add storybook-studio/src/lib/imageEngine.js storybook-studio/tests/imageEngine.test.js
git commit -m "feat: feed page visual direction into image prompts"
```

### Task 3: Editor and storyboard show the visual direction

**Files:**
- Modify: `storybook-studio/src/components/Studio.jsx:542-733`
- Modify: `storybook-studio/src/styles.css` (board visual line)
- Test: build + browser screenshot

**Interfaces:**
- Consumes: `page.visual`.

- [ ] **Step 1: Bind editor**

`openEditor` uses `page.visual || page.scene?.description || ''`.
`saveEditor` writes `page.visual = draft.description.trim()` and keeps
`scene.description` in sync for old code.
Label: “画面描述（给 AI 看）”.
Hint: “写动作、表情、视线、同伴、道具和光线；用逗号分隔”.

- [ ] **Step 2: Show a compact line on the board**

Under `page.text`, show `page.visual` when present, capped by CSS to two lines,
with a small “画面” label.

- [ ] **Step 3: Verify**

Run: `pnpm test`
Expected: 12+ tests pass.

Run: `pnpm build`
Expected: build succeeds.

Browser: open studio, edit a page, change visual, save, click AI 重画, check
request prompt contains new text. Screenshot the storyboard.

- [ ] **Step 4: Commit**

```bash
git add storybook-studio/src/components/Studio.jsx storybook-studio/src/styles.css
git commit -m "feat: show and edit AI visual direction in storyboard"
```

### Task 4: End-to-end verification

- [ ] **Step 1: Generate a page with a visual**

Use the app with a book, set a distinctive visual (`小满蹲下，双手托腮，阿团抬头看月亮`),
click AI 重画, inspect the image and confirm the action/expression appears.
- [ ] **Step 2: Check no text**

Confirm no title, page text, or labels are rendered in the image.
- [ ] **Step 3: Run full suite and build**

`pnpm test && pnpm build && node scripts/build-dsh.mjs`
- [ ] **Step 4: Reload plugin and commit/push**

Reinstall/toggle `sprout-storybook`, verify Host `47831` health, push
`b9eca43..` to `origin/main`.

