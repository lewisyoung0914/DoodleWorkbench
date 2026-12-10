import http from 'node:http'
import { callModel, llmCatalog } from './llm.js'
import { generateImage, imageCapability } from './images.js'

export const API_PORT = 47831

const ALLOWED_ORIGINS = new Set([
  'http://127.0.0.1:54502',
  'http://localhost:54502',
  'http://127.0.0.1:4173',
  'http://localhost:4173',
  'dsh-app://app',
  'null',
])

function setCors(req, res) {
  const origin = req.headers.origin
  if (origin && !ALLOWED_ORIGINS.has(origin)) return false
  if (origin) {
    res.setHeader('access-control-allow-origin', origin)
    res.setHeader('vary', 'Origin')
  } else {
    res.setHeader('access-control-allow-origin', '*')
  }
  res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS')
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
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(Object.assign(new Error('请求体过大'), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

async function route(ctx, req, res) {
  if (!setCors(req, res)) {
    json(res, 403, { ok: false, error: '不允许的来源' })
    return
  }
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  const url = new URL(req.url || '/', 'http://local')
  if (url.pathname === '/api/health' && req.method === 'GET') {
    json(res, 200, { ok: true })
    return
  }
  if (url.pathname === '/api/models' && req.method === 'GET') {
    try {
      json(res, 200, await llmCatalog(ctx))
    } catch (error) {
      json(res, 200, { ok: false, ready: false, error: error?.message || '读取模型目录失败', models: [] })
    }
    return
  }
  if (url.pathname === '/api/image/models' && req.method === 'GET') {
    try {
      json(res, 200, await imageCapability(ctx))
    } catch (error) {
      json(res, 200, { ok: false, ready: false, models: [], error: error?.message || '读取图片模型失败' })
    }
    return
  }
  if (url.pathname === '/api/image' && req.method === 'POST') {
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
  if (url.pathname === '/api/chat' && req.method === 'POST') {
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
    route(ctx, req, res).catch((error) => {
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
