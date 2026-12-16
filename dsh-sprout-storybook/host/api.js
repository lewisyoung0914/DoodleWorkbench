import http from 'node:http'
import { appendFileSync } from 'node:fs'
import { callModel, llmCatalog } from './llm.js'
import { generateImage, imageCapability } from './images.js'
import { loadLibrary, saveLibrary } from './library.js'

export const API_PORT = 47831

const ALLOWED_ORIGINS = new Set([
  'http://127.0.0.1:54502',
  'http://localhost:54502',
  'http://127.0.0.1:4173',
  'http://localhost:4173',
  'dsh-app://app',
  'null',
])

/**
 * 允许的来源：写死的桌面/开发来源，外加任意回环来源。
 * DSH 的 web 端口不固定（本机是 4145），内嵌 iframe 以 srcdoc + allow-same-origin
 * 继承父页来源，因此必须按"回环主机"放行，而不是只认固定端口，否则
 * /api/models 与 /api/chat 会一律 403「不允许的来源」。
 */
function originAllowed(origin) {
  if (ALLOWED_ORIGINS.has(origin)) return true
  let url
  try {
    url = new URL(origin)
  } catch {
    return false
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
  const host = url.hostname
  return host === '127.0.0.1' || host === 'localhost' || host === '[::1]' || host === '::1'
}

function setCors(req, res) {
  const origin = req.headers.origin
  if (origin && !originAllowed(origin)) return false
  if (origin) {
    res.setHeader('access-control-allow-origin', origin)
    res.setHeader('vary', 'Origin')
  } else {
    res.setHeader('access-control-allow-origin', '*')
  }
  res.setHeader('access-control-allow-methods', 'GET, POST, PUT, OPTIONS')
  res.setHeader('access-control-allow-headers', 'content-type')
  res.setHeader('cache-control', 'no-store')
  return true
}

function json(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

function readBody(req, limit = 120 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let tooLarge = false
    req.on('data', (chunk) => {
      size += chunk.length
      if (tooLarge) return
      if (size > limit) {
        tooLarge = true
        chunks.length = 0
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('请求体过大'), { status: 413 }))
        return
      }
      resolve(Buffer.concat(chunks).toString('utf8'))
    })
    req.on('error', reject)
  })
}

function libraryBodyLimit() {
  const custom = Number(process.env.SPROUT_LIBRARY_MAX_BYTES)
  return Number.isFinite(custom) && custom > 0 ? custom : 64 * 1024 * 1024
}

// 诊断日志：面板在 WebView 里取不到模型时，先看这里有没有请求进来。
// 有请求 = CORS/来源问题；无请求 = 网络层或被浏览器拦在发出前。
function debugLog(line) {
  try {
    const home = process.env.HOME || '/data/data/com.dsharnessmobile.shell/files/home'
    const file = `${home}/.dsh/sprout-bridge.log`
    const stamp = new Date().toISOString()
    appendFileSync(file, `${stamp} ${line}\n`)
  } catch {}
}

/** 去掉挂载前缀后的接口路径：同源挂载用 /sprout-storybook/api，独立端口用空前缀。 */
function apiPath(req, basePath) {
  const url = new URL(req.url || '/', 'http://local')
  let pathname = url.pathname
  if (basePath && pathname.startsWith(basePath)) {
    pathname = pathname.slice(basePath.length) || '/'
  }
  return pathname
}

/** 供 DSH webServer 的同源挂载复用同一套接口实现（避免再吃跨端口/跨域的坑）。 */
export function handleApi(ctx, req, res, basePath = '', options = {}) {
  return route(ctx, req, res, basePath, options)
}

async function route(ctx, req, res, basePath = '', options = {}) {
  debugLog(`REQ ${req.method} ${req.url} origin=${req.headers.origin || '-'} host=${req.headers.host || '-'} ua=${(req.headers['user-agent'] || '-').slice(0, 40)}`)
  if (!setCors(req, res)) {
    debugLog(`DENY origin=${req.headers.origin || '-'}`)
    json(res, 403, { ok: false, error: '不允许的来源' })
    return
  }
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  const pathname = apiPath(req, basePath)
  if (pathname === '/api/health' && req.method === 'GET') {
    json(res, 200, { ok: true })
    return
  }
  const libraryEnabled = options.library !== false
  if (libraryEnabled && pathname === '/api/library' && req.method === 'GET') {
    if (req.headers.origin === 'null') {
      json(res, 403, { ok: false, error: '不允许的来源' })
      return
    }
    try {
      json(res, 200, { ok: true, ...(await loadLibrary()) })
    } catch (error) {
      json(res, error?.status || 500, { ok: false, error: error?.message || '读取作品库失败' })
    }
    return
  }
  if (libraryEnabled && pathname === '/api/library' && req.method === 'PUT') {
    if (req.headers.origin === 'null') {
      json(res, 403, { ok: false, error: '不允许的来源' })
      return
    }
    try {
      const raw = await readBody(req, libraryBodyLimit())
      let body
      try {
        body = JSON.parse(raw || '{}')
      } catch {
        json(res, 400, { ok: false, error: '请求不是有效的 JSON' })
        return
      }
      const baseRevision = body?.baseRevision
      if (!('baseRevision' in (body || {})) || (baseRevision !== null && typeof baseRevision !== 'string')) {
        json(res, 400, { ok: false, error: '缺少 baseRevision' })
        return
      }
      const result = await saveLibrary(body?.books, { baseRevision })
      json(res, 200, { ok: true, ...result })
    } catch (error) {
      if (error?.conflict && error.remote) {
        json(res, 409, {
          ok: false,
          conflict: true,
          error: error.message,
          exists: error.remote.exists,
          books: error.remote.books,
          revision: error.remote.revision,
        })
        return
      }
      json(res, error?.status || 500, { ok: false, error: error?.message || '保存作品库失败' })
    }
    return
  }
  if (pathname === '/api/models' && req.method === 'GET') {
    try {
      json(res, 200, await llmCatalog(ctx))
    } catch (error) {
      json(res, 200, { ok: false, ready: false, error: error?.message || '读取模型目录失败', models: [] })
    }
    return
  }
  if (pathname === '/api/image/models' && req.method === 'GET') {
    try {
      json(res, 200, await imageCapability(ctx))
    } catch (error) {
      json(res, 200, { ok: false, ready: false, models: [], error: error?.message || '读取图片模型失败' })
    }
    return
  }
  if (pathname === '/api/image' && req.method === 'POST') {
    try {
      const raw = await readBody(req, 4 * 1024 * 1024)
      const body = JSON.parse(raw || '{}')
      const result = await generateImage(ctx, body)
      json(res, 200, result)
    } catch (error) {
      json(res, 500, { ok: false, error: error?.message || 'AI 画图失败' })
    }
    return
  }
  if (pathname === '/api/chat' && req.method === 'POST') {
    try {
      const raw = await readBody(req)
      const body = JSON.parse(raw || '{}')
      const system = String(body.system || '').slice(0, 12_000)
      const user = String(body.user || '').slice(0, 24_000)
      if (!user.trim()) {
        json(res, 400, { ok: false, error: '缺少 user' })
        return
      }
      const maxTokens = Math.max(256, Math.min(4096, Number(body.maxTokens) || 2600))
      const result = await callModel(ctx, {
        system,
        user,
        maxTokens,
        provider: body.provider,
        model: body.model,
      })
      json(res, 200, { ok: true, ...result })
    } catch (error) {
      json(res, error?.status || 500, { ok: false, error: error?.message || '模型调用失败' })
    }
    return
  }
  json(res, 404, { ok: false, error: 'Not found' })
}

export function startApi(ctx) {
  const server = http.createServer((req, res) => {
    // 独立端口只做 AI 桥，不暴露作品库：它没有 DSH 的同源鉴权。
    route(ctx, req, res, '', { library: false }).catch((error) => {
      if (!res.headersSent) json(res, 500, { ok: false, error: error?.message || '服务器内部错误' })
      else res.end()
    })
  })
  server.on('error', (error) => {
    console.error(`[sprout-storybook] model bridge ${API_PORT}: ${error.message}`)
  })
  server.listen(API_PORT, '127.0.0.1', () => {
    console.log(`[sprout-storybook] model bridge on http://127.0.0.1:${API_PORT}`)
  })
  return server
}
