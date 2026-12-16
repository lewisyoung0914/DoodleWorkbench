import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const BASE_URL = 'http://127.0.0.1:4173/'
const API_PATTERN = '**/sprout-storybook/api/library'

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

const state = { books: null, frozen: false, mode: 'ok' }
const puts = []
let gets = 0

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
      }),
    })
    return
  }
  if (request.method() === 'PUT') {
    const body = request.postDataJSON()
    puts.push(body)
    if (!state.frozen) state.books = body.books
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, count: body.books.length, bytes: 0 }),
    })
    return
  }
  await route.continue()
})

let result = { ok: false }
try {
  // 1) 磁盘文件不存在：首次打开应把 localStorage 里的书库迁移上去。
  await page.goto(BASE_URL, { waitUntil: 'networkidle' })
  await waitFor(() => puts.length > 0, 8000, '迁移 PUT')
  assert.ok(
    puts[0].books.some((book) => book.id === 'demo-snail-sunrise'),
    '首次 PUT 应包含示例书',
  )
  assert.ok(gets >= 1, '应至少请求一次 GET /api/library')

  // 让迁移后多余的防抖保存落定，再固定“磁盘内容”用于验证文件存在时的读取。
  await page.waitForTimeout(700)
  state.frozen = true
  const migrated = state.books || puts[0].books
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

  // 2) 磁盘有书：应以磁盘为准，并且不再写 localStorage。
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByText('磁盘上的书').first().waitFor({ timeout: 8000 })
  const localTitles = await page.evaluate(() => {
    try {
      return JSON.parse(localStorage.getItem('sprout-storybook.books.v1') || '[]').map((book) => book.title)
    } catch {
      return []
    }
  })
  assert.ok(
    !localTitles.includes('磁盘上的书'),
    'host 模式不应把磁盘书库写回 localStorage',
  )

  // 3) 磁盘文件存在但为空：尊重“用户删光了”，不再从 localStorage 迁移。
  state.books = []
  const putsBefore = puts.length
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(900)
  const nonEmptyPuts = puts
    .slice(putsBefore)
    .filter((body) => Array.isArray(body.books) && body.books.length > 0)
  assert.equal(nonEmptyPuts.length, 0, '空书库不应触发迁移')

  // 4) 读取磁盘失败：应提示用户并回退 localStorage，不用本地书库覆盖磁盘。
  state.mode = 'error'
  const putsBeforeError = puts.length
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByText('读取磁盘作品库失败').first().waitFor({ timeout: 5000 })
  await page.waitForTimeout(700)
  assert.equal(puts.slice(putsBeforeError).length, 0, '读取失败后不应写磁盘')

  result = { ok: true, gets, puts: puts.length, pageErrors }
} catch (error) {
  result = { ok: false, error: error?.message || String(error), pageErrors }
  process.exitCode = 1
} finally {
  await browser.close()
}

console.log(JSON.stringify(result, null, 2))
