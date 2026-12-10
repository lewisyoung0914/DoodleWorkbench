import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { startApi } from './host/api.js'

const PREFIX = '/sprout-storybook'
const ROOT = path.dirname(fileURLToPath(import.meta.url))
const APP_HTML = readFileSync(path.join(ROOT, 'app.html'), 'utf8')

function unauthorized(ctx, req) {
  const connection = ctx.get?.('connection')
  if (typeof connection?.requestRejection !== 'function') return false
  return Boolean(connection.requestRejection({ headers: req.headers }))
}

export const name = 'dsh-sprout-storybook'

export default {
  inject: ['webServer'],
  apply(ctx) {
    ctx.effect(() => {
      const server = startApi(ctx)
      return () => server.close()
    }, 'dsh-sprout-storybook: DSH model bridge')

    ctx.effect(
      () =>
        ctx.webServer.register({
          kind: 'prefix',
          path: PREFIX,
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
            res.statusCode = 200
            res.setHeader('content-type', 'text/html; charset=utf-8')
            res.setHeader('content-length', Buffer.byteLength(APP_HTML))
            res.setHeader('cache-control', 'no-store')
            res.setHeader('x-content-type-options', 'nosniff')
            if (req.method === 'HEAD') {
              res.end()
              return
            }
            res.end(APP_HTML)
          },
        }),
      'dsh-sprout-storybook: /sprout-storybook app',
    )
  },
}
