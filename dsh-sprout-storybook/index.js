import { appendFileSync, existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleApi, startApi } from './host/api.js?v=2'

const PREFIX = '/sprout-storybook'
const API_PREFIX = `${PREFIX}/api`
const ROOT = path.dirname(fileURLToPath(import.meta.url))
const ASSET_PREFIX = `${PREFIX}/asset`
const ASSET_ROOT = path.join(ROOT, 'assets')
/** 每次请求现读：改完 app.html 刷新页面即可生效，不必重载插件。 */
function readAppHtml() {
  return readFileSync(path.join(ROOT, 'app.html'), 'utf8')
}

const ASSET_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
}

/** 把 /sprout-storybook/asset/styles/watercolor 这类无扩展名请求解析成磁盘文件。 */
function resolveAsset(relative) {
  const clean = String(relative || '').replace(/^\/+/, '')
  if (!clean || clean.includes('..')) return null
  const base = path.join(ASSET_ROOT, clean)
  if (!base.startsWith(ASSET_ROOT)) return null
  const candidates = path.extname(base) ? [base] : [base, `${base}.png`, `${base}.jpg`, `${base}.webp`]
  for (const candidate of candidates) {
    try {
      if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
    } catch {}
  }
  return null
}

function apiLog(line) {
  try {
    const home = process.env.HOME || '/data/data/com.dsharnessmobile.shell/files/home'
    appendFileSync(`${home}/.dsh/sprout-bridge.log`, `${new Date().toISOString()} ${line}\n`)
  } catch {}
}

function unauthorized(ctx, req) {
  const connection = ctx.get?.('connection')
  if (typeof connection?.requestRejection !== 'function') return false
  return Boolean(connection.requestRejection({ headers: req.headers }))
}

export const name = 'dsh-sprout-storybook'

export default {
  inject: ['webServer'],
  apply(ctx) {
    // 独立端口桥：给 /sprout-storybook/ 独立页与桌面浏览器用。
    ctx.effect(() => {
      const server = startApi(ctx)
      return () => server.close()
    }, 'dsh-sprout-storybook: DSH model bridge')

    // 同源桥：DSH 侧栏面板是 srcdoc iframe，直接跨端口请求会被宿主
    // 的 WebView 拦掉（请求根本不到家，表现为"一直正在读取模型目录"）。
    // 挂在 DSH 自己的 webServer 上，源一致，没有 CORS、也没有第二个端口。
    ctx.effect(
      () =>
        ctx.webServer.register({
          kind: 'prefix',
          path: API_PREFIX,
          handler: (req, res) => {
            const denied = unauthorized(ctx, req)
            apiLog(`API ${req.method} ${req.url} denied=${denied} cookie=${Boolean(req.headers.cookie)} origin=${req.headers.origin || '-'} ua=${(req.headers['user-agent'] || '-').slice(0, 40)}`)
            if (denied) {
              res.statusCode = 403
              res.setHeader('content-type', 'text/plain; charset=utf-8')
              res.end('Forbidden')
              return
            }
            Promise.resolve(handleApi(ctx, req, res, PREFIX)).catch((error) => {
              if (res.headersSent) {
                res.end()
                return
              }
              res.statusCode = 500
              res.setHeader('content-type', 'application/json; charset=utf-8')
              res.end(JSON.stringify({ ok: false, error: error?.message || '接口异常' }))
            })
          },
        }),
      'dsh-sprout-storybook: /sprout-storybook/api',
    )

    // 画风示意图等静态资源：走同源，避免再开端口。
    ctx.effect(
      () =>
        ctx.webServer.register({
          kind: 'prefix',
          path: ASSET_PREFIX,
          handler: (req, res) => {
            if (req.method !== 'GET' && req.method !== 'HEAD') {
              res.statusCode = 405
              res.setHeader('allow', 'GET, HEAD')
              res.end('Method not allowed')
              return
            }
            if (unauthorized(ctx, req)) {
              res.statusCode = 403
              res.end('Forbidden')
              return
            }
            let relative = ''
            try {
              relative = decodeURIComponent(new URL(req.url || '/', 'http://local').pathname).slice(ASSET_PREFIX.length)
            } catch {
              relative = ''
            }
            const file = resolveAsset(relative)
            apiLog(`ASSET ${req.method} ${relative} -> ${file ? 'ok' : '404'}`)
            if (!file) {
              res.statusCode = 404
              res.end('Not found')
              return
            }
            const body = readFileSync(file)
            res.statusCode = 200
            res.setHeader('content-type', ASSET_TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream')
            res.setHeader('content-length', body.length)
            res.setHeader('cache-control', 'public, max-age=3600')
            if (req.method === 'HEAD') {
              res.end()
              return
            }
            res.end(body)
          },
        }),
      'dsh-sprout-storybook: /sprout-storybook/asset',
    )

    ctx.effect(
      () =>
        ctx.webServer.register({
          kind: 'prefix',
          path: PREFIX,
          handler: (req, res) => {
            apiLog(`PAGE ${req.method} ${req.url} cookie=${Boolean(req.headers.cookie)} denied=${unauthorized(ctx, req)} ua=${(req.headers['user-agent'] || '-').slice(0, 40)}`)
            if (req.method !== 'GET' && req.method !== 'HEAD') {
              res.statusCode = 405
              res.setHeader('allow', 'GET, HEAD')
              res.end('Method not allowed')
              return
            }
            if (unauthorized(ctx, req)) {
              res.statusCode = 403
              res.end('Forbidden')
              return
            }
            const html = readAppHtml()
            res.statusCode = 200
            res.setHeader('content-type', 'text/html; charset=utf-8')
            res.setHeader('content-length', Buffer.byteLength(html))
            res.setHeader('cache-control', 'no-store')
            res.setHeader('x-content-type-options', 'nosniff')
            if (req.method === 'HEAD') {
              res.end()
              return
            }
            res.end(html)
          },
        }),
      'dsh-sprout-storybook: /sprout-storybook app',
    )
  },
}