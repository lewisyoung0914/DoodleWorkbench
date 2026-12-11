import { ageProfile } from '../data/ages.js'
import { isRemoteAIReady } from './storage.js'
import { reinterpretScene } from './storyEngine.js'

const DSH_API_FALLBACK = 'http://127.0.0.1:47831'

export function dshApiBase() {
  return (typeof window !== 'undefined' && window.__SPROUT_DSH_API__) || DSH_API_FALLBACK
}

export async function fetchDSHModels() {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(`${dshApiBase()}/api/models`, {
      method: 'GET',
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!response.ok) throw new Error(`DSH 模型目录返回 ${response.status}`)
    return await response.json()
  } catch (error) {
    if (error.name === 'AbortError') return { ok: false, ready: false, models: [], error: 'DSH 模型目录连接超时' }
    return { ok: false, ready: false, models: [], error: error.message || '无法连接 DSH 模型目录' }
  } finally {
    clearTimeout(timer)
  }
}

function stripCodeFence(text) {
  return String(text)
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
}

function parseJSON(text) {
  const cleaned = stripCodeFence(text)
  try {
    return JSON.parse(cleaned)
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1))
    }
    throw new Error('AI 返回的内容不是有效 JSON')
  }
}

async function dshChat(settings, messages, { maxTokens = 2400 } = {}) {
  const system = messages.find((message) => message.role === 'system')?.content || ''
  const user = messages
    .filter((message) => message.role !== 'system')
    .map((message) => (typeof message.content === 'string' ? message.content : ''))
    .join('\n\n')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 90000)
  try {
    const response = await fetch(`${dshApiBase()}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: settings.provider,
        model: settings.model,
        system,
        user,
        maxTokens,
      }),
      signal: controller.signal,
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok || !data.ok) {
      throw new Error(data.error || `DSH 模型返回 ${response.status}`)
    }
    if (!data.text) throw new Error('DSH 模型没有返回故事内容')
    return data.text
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('DSH 模型构思超时，已切回本地故事引擎')
    throw error
  } finally {
    clearTimeout(timer)
  }
}

async function chat(settings, messages, { maxTokens = 2400, temperature = 0.9 } = {}) {
  if (!isRemoteAIReady(settings)) {
    throw new Error('还没有配置 AI 接口')
  }
  if (settings.mode === 'dsh') {
    return dshChat(settings, messages, { maxTokens })
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 45000)
  try {
    const response = await fetch(`${settings.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: settings.model.trim(),
        temperature,
        max_tokens: maxTokens,
        messages,
      }),
      signal: controller.signal,
    })
    if (!response.ok) {
      const detail = await response.text().catch(() => '')
      throw new Error(`AI 接口返回 ${response.status}${detail ? `：${detail.slice(0, 160)}` : ''}`)
    }
    const data = await response.json()
    const content = data?.choices?.[0]?.message?.content
    if (!content) throw new Error('AI 没有返回故事内容')
    return content
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('AI 构思超时了，已切回本地故事引擎')
    throw error
  } finally {
    clearTimeout(timer)
  }
}

export function cleanVisual(value) {
  return String(value || '')
    .replace(/[“”"「」『』]/g, '')
    .replace(/[\r\n]+/g, '，')
    .replace(/[。；;]/g, '，')
    .replace(/\s+/g, ' ')
    .replace(/，{2,}/g, '，')
    .replace(/^，|，$/g, '')
    .trim()
    .slice(0, 180)
}

export function normalizeAIPages(book, parsedPages) {
  return book.pages.map((page, index) => {
    const candidate = parsedPages[index]
    const text = typeof candidate === 'string' ? candidate : candidate?.text
    const visual = typeof candidate === 'object' ? cleanVisual(candidate?.visual) : ''
    const next = { ...page }
    if (text && String(text).trim()) next.text = String(text).trim().slice(0, 220)
    if (visual) {
      next.visual = visual
      next.scene = reinterpretScene(visual, page.scene || {})
    }
    return next
  })
}

export async function enhanceStoryWithAI(book, input, settings) {
  const pageCount = book.pages.length
  const profile = ageProfile(input.age)
  const system = `你是一位为 ${profile.label.replace('–', '-')} 孩子创作中文图画书的编辑。${profile.narration}每页最多 ${profile.maxChars} 个汉字、最多 ${profile.maxSentences} 句。文字温柔、具体、有画面感，不教训人，不出现暴力、死亡、恐怖或成人议题。只输出 JSON，不要输出 Markdown。`
  const user = `请把孩子的这个念头扩写成一本 ${pageCount} 页的图画书：
“${input.idea}”
孩子年龄：${profile.label}（${profile.id}）。每页不超过 ${profile.maxChars} 个汉字、最多 ${profile.maxSentences} 句；${profile.allowTurn ? '可以安排一次小转折或悬念。' : '不要转折和悬念，用重复的节奏往前推。'}
主角与设定参考：${book.pages[0]?.scene?.heroKind || '孩子'}，故事气质：${book.themeLabel}。
要求：
1. 有一条清楚、温暖的小故事线：日常 → 小麻烦 → 出发 → 遇见 → 想办法 → 温暖解决 → 回家。
2. 每页文字要能配一幅画，避免抽象说理；保留孩子原话里的角色和物品。
3. 主角称呼要前后一致，不要突然换名字。
4. 最后一页落在安心、满足的感觉上。
5. 每页除了 text，还要给 visual：用逗号分隔的中文画面短词，顺序是景别/机位、主角动作、表情、视线/手部、同伴动作、关键道具、环境、光线。visual 只写画面，不写故事句子、书名、对白、页数或解释。
6. 返回严格 JSON：{"title":"不超过12字","subtitle":"一句话","pages":[{"text":"这一页的文字","visual":"中景，小满蹲下，双手托腮，眼睛睁大，阿团抬头，灯笼，月光"}]}，pages 必须正好 ${pageCount} 项。`
  const content = await chat(settings, [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ], { maxTokens: 3600 })
  const parsed = parseJSON(content)
  if (!parsed?.title || !Array.isArray(parsed.pages) || parsed.pages.length < 3) {
    throw new Error('AI 返回的故事结构不完整')
  }
  return {
    ...book,
    title: String(parsed.title).trim().slice(0, 24),
    subtitle: String(parsed.subtitle || book.subtitle).trim().slice(0, 48),
    pages: normalizeAIPages(book, parsed.pages),
    aiEnhanced: true,
  }
}

export async function testAIConnection(settings) {
  if (settings.mode === 'dsh') {
    const catalog = await fetchDSHModels()
    if (!catalog.ok || !catalog.ready) {
      throw new Error(catalog.error || 'DSH 当前没有可用模型')
    }
    return `DSH 已连接 · ${catalog.default?.model || '默认模型'} · ${catalog.models?.length || 0} 个模型`
  }
  const content = await chat(
    settings,
    [
      { role: 'system', content: '你是一个连接测试助手。' },
      { role: 'user', content: '请只回复四个字：连接成功' },
    ],
    { maxTokens: 20, temperature: 0 },
  )
  return content.trim().slice(0, 80)
}
