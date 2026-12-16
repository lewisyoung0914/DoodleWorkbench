import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const BASE_URL = 'http://127.0.0.1:4173/'
const API_PATTERN = '**/sprout-storybook/api/library'
const BOOKS_KEY = 'sprout-storybook.books.v1'
const PENDING_KEY = 'sprout-storybook.pending.v1'

async function waitFor(check, timeoutMs, label) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    if (check()) return
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  throw new Error(`等待超时：${label}`)
}

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
})
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  locale: 'zh-CN',
})

// 模拟 DSH 构建产物注入的桥地址与 host 存储标记；用 page.route 假装磁盘 API。
// 覆盖 index.html 里写死的 47831 开发桥地址，确保请求走同源 /sprout-storybook。
await context.addInitScript(() => {
  Object.defineProperty(window, '__SPROUT_DSH_API__', {
    configurable: true,
    get: () => location.origin + '/sprout-storybook',
  })
  window.__SPROUT_HOST_LIBRARY__ = true
})

const page = await context.newPage()
const pageErrors = []
page.on('pageerror', (error) => pageErrors.push(error.message))

const state = { books: null, revision: null, mode: 'ok', failPut: false }
const puts = []
let gets = 0
let revisionCounter = 0
const nextRevision = () => `rev-${++revisionCounter}`

await page.route(API_PATTERN, async (route) => {
  const request = route.request()
  if (request.method() === 'GET') {
    gets += 1
    if (state.mode === 'error') {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, error: '作品库文件已损坏' }),
      })
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        exists: state.books !== null,
        books: state.books || [],
        revision: state.revision,
      }),
    })
    return
  }
  if (request.method() === 'PUT') {
    const body = request.postDataJSON()
    puts.push(body)
    if (state.failPut) {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, error: '磁盘写入失败' }),
      })
      return
    }
    const matches = state.books !== null
      ? body.baseRevision === state.revision
      : body.baseRevision === null
    if (!matches) {
      await route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: false,
          conflict: true,
          error: '作品库已在别处更新',
          exists: state.books !== null,
          books: state.books || [],
          revision: state.revision,
        }),
      })
      return
    }
    state.books = body.books
    state.revision = nextRevision()
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        count: body.books.length,
        bytes: 0,
        revision: state.revision,
      }),
    })
    return
  }
  await route.continue()
})

async function createBook(idea) {
  await page.getByRole('textbox', { name: '故事灵感' }).fill(idea)
  await page.getByRole('textbox', { name: '小作者' }).fill('林小满')
  await page.getByRole('button', { name: /让小芽发芽/ }).click()
  await page.getByRole('heading', { name: /故事长出了 \d+ 片叶子/ }).waitFor({ timeout: 15000 })
}

let result = { ok: false }
try {
  // 1) 磁盘文件不存在：首次打开应把 localStorage 里的书库迁上去，且加载后不再多余写回。
  await page.goto(BASE_URL, { waitUntil: 'networkidle' })
  await waitFor(() => puts.length > 0, 8000, '迁移 PUT')
  assert.equal(puts[0].baseRevision, null, '首次创建必须以 baseRevision=null 进行')
  assert.ok(
    puts[0].books.some((book) => book.id === 'demo-snail-sunrise'),
    '首次 PUT 应包含示例书',
  )
  assert.ok(gets >= 1, '应至少请求一次 GET /api/library')
  await page.waitForTimeout(600)
  assert.equal(puts.length, 1, '加载后不应再自动保存')
  const migrated = state.books

  // 2) 磁盘有书：应以磁盘为准，加载后不写回，也不写 localStorage。
  const demo = migrated.find((book) => book.id === 'demo-snail-sunrise')
  state.books = [
    ...migrated,
    {
      ...demo,
      id: 'disk-only',
      title: '磁盘上的书',
      isDemo: false,
      updatedAt: new Date().toISOString(),
    },
  ]
  state.revision = nextRevision()
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByText('磁盘上的书').first().waitFor({ timeout: 8000 })
  await page.waitForTimeout(600)
  assert.equal(puts.length, 1, '从磁盘加载后不应自动 PUT')
  const localTitles = await page.evaluate((key) => {
    try {
      return JSON.parse(localStorage.getItem(key) || '[]').map((book) => book.title)
    } catch {
      return []
    }
  }, BOOKS_KEY)
  assert.ok(!localTitles.includes('磁盘上的书'), 'host 模式不应把磁盘书库写回 localStorage')

  // 3) 磁盘文件存在但为空：尊重“用户删光了”，不再从 localStorage 迁移，也不写回。
  state.books = []
  state.revision = nextRevision()
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByText('书架还空着').first().waitFor({ timeout: 8000 })
  await page.waitForTimeout(600)
  assert.equal(puts.length, 1, '空书库不应触发迁移或自动保存')

  // 4) 读取磁盘失败：显示错误与重试，不修改磁盘；修好后重试能正常打开。
  state.mode = 'error'
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByText('读取磁盘作品库失败').first().waitFor({ timeout: 8000 })
  await page.getByRole('button', { name: '重试' }).waitFor({ timeout: 5000 })
  await page.waitForTimeout(400)
  assert.equal(puts.length, 1, '读取失败时不应写磁盘')
  state.mode = 'ok'
  await page.getByRole('button', { name: '重试' }).click()
  await page.getByText('书架还空着').first().waitFor({ timeout: 8000 })
  await page.waitForTimeout(500)
  assert.equal(puts.length, 1, '空书库重试后仍不应写回')

  // 5) 写盘失败：留在 host 模式、提示用户、把书稿暂存浏览器；重开后自动恢复到磁盘。
  state.failPut = true
  await createBook('小狐狸捡到一支会画梦的画笔，想给生病的月亮画一个朋友')
  await page.getByText('保存到磁盘失败').first().waitFor({ timeout: 8000 })
  assert.equal(state.books.length, 0, '写盘失败时磁盘保持不变')
  const pendingBefore = await page.evaluate((key) => Boolean(localStorage.getItem(key)), PENDING_KEY)
  assert.ok(pendingBefore, '写盘失败后应有待同步标记')
  state.failPut = false
  await page.reload({ waitUntil: 'networkidle' })
  await waitFor(() => state.books?.length === 1, 8000, '重开后待同步书稿上传到磁盘')
  await page.locator('.recent-card').first().waitFor({ timeout: 8000 })
  const pendingAfter = await page.evaluate((key) => Boolean(localStorage.getItem(key)), PENDING_KEY)
  assert.ok(!pendingAfter, '恢复成功后应清除待同步标记')

  // 6) 另一个窗口改了磁盘：本窗口保存冲突时合并远端新增，不覆盖对方。
  const remoteCopy = {
    ...state.books[0],
    id: 'remote-book',
    title: '另一个窗口的书',
    isDemo: false,
    updatedAt: new Date().toISOString(),
  }
  state.books = [...state.books, remoteCopy]
  state.revision = nextRevision()
  await createBook('小鲸鱼想收集全世界的雨声，做一首送给妈妈的摇篮曲')
  await waitFor(() => state.books?.length === 3, 10000, '冲突合并后的磁盘书库')
  assert.ok(
    state.books.some((book) => book.id === 'remote-book'),
    '冲突合并应保留另一个窗口新增的书',
  )

  // 7) 编辑后立刻刷新（300ms 防抖尚未触发）：pagehide 暂存 + 下次打开恢复，不丢最后修改。
  await page.locator('.story-title-card input').first().fill('关窗前改的书名')
  await page.waitForTimeout(50)
  await page.reload({ waitUntil: 'networkidle' })
  await waitFor(
    () => (state.books || []).some((book) => book.title === '关窗前改的书名'),
    10000,
    '刷新后保留最后修改的书名',
  )

  result = { ok: true, gets, puts: puts.length, books: state.books.length, pageErrors }
} catch (error) {
  result = { ok: false, error: error?.message || String(error), pageErrors }
  process.exitCode = 1
} finally {
  await browser.close()
}

console.log(JSON.stringify(result, null, 2))
