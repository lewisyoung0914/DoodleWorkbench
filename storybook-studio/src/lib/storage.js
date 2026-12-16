import { DEMO_BOOK } from '../data/demo.js'
import { normalizeBook } from './wizard.js'
import { dshApiBase, hasHostBridge } from './bridge.js'

const BOOKS_KEY = 'sprout-storybook.books.v1'
const SETTINGS_KEY = 'sprout-storybook.ai.v1'
const SEEN_KEY = 'sprout-storybook.seen.v1'
const PENDING_KEY = 'sprout-storybook.pending.v1'
const HOST_READ_TIMEOUT_MS = 15000

export const DEFAULT_AI_SETTINGS = {
  mode: 'local',
  useRemote: false,
  provider: '',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: '',
}

export function normalizeAISettings(value = {}) {
  const merged = { ...DEFAULT_AI_SETTINGS, ...value }
  const mode =
    value.mode === 'dsh' || value.mode === 'openai' || value.mode === 'local'
      ? value.mode
      : value.useRemote
        ? 'openai'
        : 'local'
  return {
    ...merged,
    mode,
    useRemote: mode !== 'local',
  }
}

function canStore() {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage)
  } catch {
    return false
  }
}

export function migrateDemoBook(books) {
  if (!Array.isArray(books)) return books
  const hasOldDemo = books.some((book) => book?.isDemo && book.id !== DEMO_BOOK.id)
  if (!hasOldDemo) return books
  return books.map((book) => (
    book?.isDemo && book.id !== DEMO_BOOK.id ? { ...DEMO_BOOK } : book
  ))
}

export function loadBooks() {
  if (!canStore()) return [DEMO_BOOK]
  try {
    const raw = window.localStorage.getItem(BOOKS_KEY)
    if (!raw) {
      if (!hasHostBridge()) {
        try {
          window.localStorage.setItem(BOOKS_KEY, JSON.stringify([DEMO_BOOK]))
        } catch {}
      }
      return [DEMO_BOOK]
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [DEMO_BOOK]
    return normalizeBooks(parsed)
  } catch {
    return [DEMO_BOOK]
  }
}

export function normalizeBooks(books) {
  if (!Array.isArray(books)) return []
  return migrateDemoBook(
    books.filter((book) => book && book.id && Array.isArray(book.pages)),
  ).map((book) => normalizeBook(book))
}

export function saveBooks(books) {
  if (!canStore()) return false
  try {
    window.localStorage.setItem(BOOKS_KEY, JSON.stringify(books))
    return true
  } catch (error) {
    console.warn('保存绘本失败', error)
    return false
  }
}

/** 记录“浏览器里有一份还没成功写到磁盘的书稿”，下次打开时用于恢复。 */
export function markPendingBooks(baseRevision) {
  if (!canStore()) return false
  try {
    window.localStorage.setItem(PENDING_KEY, JSON.stringify({
      baseRevision: typeof baseRevision === 'string' ? baseRevision : null,
      savedAt: new Date().toISOString(),
    }))
    return true
  } catch {
    return false
  }
}

export function clearPendingBooks() {
  if (!canStore()) return
  try {
    window.localStorage.removeItem(PENDING_KEY)
  } catch {}
}

export function loadPendingBooks() {
  if (!canStore()) return null
  try {
    const raw = window.localStorage.getItem(PENDING_KEY)
    if (!raw) return null
    const meta = JSON.parse(raw)
    const booksRaw = window.localStorage.getItem(BOOKS_KEY)
    if (!booksRaw) return null
    return {
      baseRevision: typeof meta?.baseRevision === 'string' ? meta.baseRevision : null,
      savedAt: meta?.savedAt || null,
      books: normalizeBooks(JSON.parse(booksRaw)),
    }
  } catch {
    return null
  }
}

export async function fetchHostBooks() {
  if (!hasHostBridge()) {
    return { ok: false, exists: false, books: [], error: '宿主桥不可用' }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), HOST_READ_TIMEOUT_MS)
  try {
    const response = await fetch(`${dshApiBase()}/api/library`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok || !data.ok) {
      throw new Error(data.error || `作品库接口返回 ${response.status}`)
    }
    return {
      ok: true,
      exists: Boolean(data.exists),
      books: normalizeBooks(data.books),
      revision: typeof data.revision === 'string' ? data.revision : null,
      error: null,
    }
  } catch (error) {
    const message = error?.name === 'AbortError'
      ? '读取作品库超时'
      : error?.message || '无法读取作品库'
    return { ok: false, exists: false, books: [], error: message }
  } finally {
    clearTimeout(timer)
  }
}

export async function saveHostBooks(books, baseRevision = null) {
  if (!hasHostBridge()) throw new Error('宿主桥不可用')
  const response = await fetch(`${dshApiBase()}/api/library`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ books, baseRevision: baseRevision ?? null }),
  })
  const data = await response.json().catch(() => ({}))
  if (response.status === 409 && data?.conflict) {
    const error = new Error(data.error || '作品库已在别处更新')
    error.status = 409
    error.conflict = true
    error.remote = {
      exists: Boolean(data.exists),
      books: normalizeBooks(data.books),
      revision: typeof data.revision === 'string' ? data.revision : null,
    }
    throw error
  }
  if (!response.ok || !data.ok) {
    const error = new Error(data.error || `保存作品库失败（${response.status}）`)
    error.status = response.status
    throw error
  }
  return data
}

export function loadAISettings() {
  if (!canStore()) return DEFAULT_AI_SETTINGS
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_AI_SETTINGS
    return normalizeAISettings(JSON.parse(raw))
  } catch {
    return DEFAULT_AI_SETTINGS
  }
}

export function saveAISettings(settings) {
  if (!canStore()) return
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch (error) {
    console.warn('保存 AI 设置失败', error)
  }
}

export function hasSeenWelcome() {
  if (!canStore()) return false
  try {
    return window.localStorage.getItem(SEEN_KEY) === 'yes'
  } catch {
    return false
  }
}

export function markWelcomeSeen() {
  if (!canStore()) return
  try {
    window.localStorage.setItem(SEEN_KEY, 'yes')
  } catch {
    // no-op
  }
}

export function isRemoteAIReady(settings) {
  const value = normalizeAISettings(settings)
  if (value.mode === 'dsh') return Boolean(value.provider?.trim() && value.model?.trim())
  if (value.mode === 'openai') {
    return Boolean(value.baseUrl?.trim() && value.apiKey?.trim() && value.model?.trim())
  }
  return false
}

export function uniqueTitle(title, books, currentId = null) {
  const base = String(title || '未命名绘本').trim() || '未命名绘本'
  const others = books.filter((book) => book.id !== currentId)
  if (!others.some((book) => book.title === base)) return base
  let index = 2
  while (others.some((book) => book.title === `${base} ${index}`)) index += 1
  return `${base} ${index}`
}
