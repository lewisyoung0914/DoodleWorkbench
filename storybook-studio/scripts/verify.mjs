import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const ARTIFACTS = path.resolve('.artifacts')
await mkdir(ARTIFACTS, { recursive: true })

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
})
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  locale: 'zh-CN',
})
const page = await context.newPage()
const consoleErrors = []
const pageErrors = []
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => pageErrors.push(error.message))

async function shot(name) {
  await page.waitForTimeout(350)
  await page.screenshot({ path: path.join(ARTIFACTS, `${name}.png`), fullPage: false })
}

await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
await shot('01-home-desktop')

await page.getByRole('button', { name: '阅读《小蜗牛去看日出》' }).click()
await page.waitForTimeout(350)
await shot('02-reader-cover')
await page.getByRole('button', { name: '翻开这本书' }).click()
await page.waitForTimeout(600)
await shot('03-reader-spread-1')
await page.getByRole('button', { name: '下一页', exact: true }).last().click()
await page.waitForTimeout(900)
await shot('04-reader-spread-2')
await page.keyboard.press('Escape')

await page.getByRole('button', { name: /我的书架/ }).click()
await shot('05-library')
await page.getByRole('button', { name: '更多操作' }).click()
await shot('06-library-menu')
await page.keyboard.press('Escape')

// Create a brand new book through the primary journey.
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
await page.getByRole('textbox', { name: '故事灵感' }).fill('小狐狸捡到一支会画梦的画笔，想给生病的月亮画一个朋友')
await page.getByRole('textbox', { name: '小作者' }).fill('林小满')
await page.getByRole('button', { name: /让小芽发芽/ }).click()
await page.getByRole('heading', { name: /故事长出了 \d+ 片叶子/ }).waitFor({ timeout: 15000 })
await shot('07-studio-story')

await page.locator('.step-list button').filter({ hasText: '画风' }).click()
await page.waitForTimeout(450)
await shot('08-studio-style')
await page.locator('.style-card').filter({ hasText: '蜡笔童画' }).click()
await page.locator('.step-footer .btn.primary').click()
await page.waitForTimeout(500)
await shot('09-studio-storyboard')

await page.locator('.step-footer .btn.primary').click()
await page.waitForTimeout(500)
await shot('10-studio-finish')

const downloadPromise = page.waitForEvent('download', { timeout: 8000 }).catch(() => null)
await page.getByRole('button', { name: /电子书/ }).click()
const download = await downloadPromise
if (download) await download.saveAs(path.join(ARTIFACTS, 'exported-book.html'))

await page.getByRole('button', { name: /翻开绘本/ }).first().click()
await page.waitForTimeout(450)
await shot('11-new-book-cover')
await page.getByRole('button', { name: '翻开这本书' }).click()
await page.waitForTimeout(700)
await shot('12-new-book-spread')

const result = {
  consoleErrors,
  pageErrors,
  title: await page.title(),
  localStorageBooks: await page.evaluate(() => {
    try {
      return JSON.parse(localStorage.getItem('sprout-storybook.books.v1') || '[]').length
    } catch {
      return -1
    }
  }),
  download: Boolean(download),
}

// Mobile pass.
await page.setViewportSize({ width: 390, height: 844 })
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
await shot('13-home-mobile')
const mobileBook = page.locator('button[aria-label^="阅读《"]').first()
await mobileBook.click()
await page.waitForTimeout(350)
await shot('14-reader-cover-mobile')
await page.getByRole('button', { name: '翻开这本书' }).click()
await page.waitForTimeout(550)
await shot('15-reader-page-mobile')
await page.keyboard.press('ArrowRight')
await page.waitForTimeout(400)
await shot('16-reader-page-mobile-next')

await page.keyboard.press('Escape')
await page.getByRole('button', { name: '编辑', exact: true }).click().catch(() => {})
await page.waitForTimeout(500)
await shot('17-studio-mobile')

result.mobileOverflow = await page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
}))
console.log(JSON.stringify(result, null, 2))
await browser.close()
