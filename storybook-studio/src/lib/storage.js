import { DEMO_BOOK } from '../data/demo.js'
import { normalizeBook } from './wizard.js'

const BOOKS_KEY = 'sprout-storybook.books.v1'
const SETTINGS_KEY = 'sprout-storybook.ai.v1'
const SEEN_KEY = 'sprout-storybook.seen.v1'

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
      window.localStorage.setItem(BOOKS_KEY, JSON.stringify([DEMO_BOOK]))
      return [DEMO_BOOK]
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [DEMO_BOOK]
    return migrateDemoBook(
      parsed.filter((book) => book && book.id && Array.isArray(book.pages)),
    ).map((book) => normalizeBook(book))
  } catch {
    return [DEMO_BOOK]
  }
}

export function saveBooks(books) {
  if (!canStore()) return
  try {
    window.localStorage.setItem(BOOKS_KEY, JSON.stringify(books))
  } catch (error) {
    console.warn('保存绘本失败', error)
  }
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
