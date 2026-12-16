import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import http from 'node:http'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { handleApi } from '../../dsh-sprout-storybook/host/api.js'

let dir
let server
let base

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'sprout-api-'))
  process.env.SPROUT_LIBRARY_DIR = dir
  server = http.createServer((req, res) => {
    Promise.resolve(handleApi({}, req, res)).catch((error) => {
      res.statusCode = 500
      res.end(error?.message || 'error')
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${server.address().port}`
})

afterEach(async () => {
  delete process.env.SPROUT_LIBRARY_DIR
  server.closeAllConnections?.()
  await new Promise((resolve) => server.close(resolve))
  await rm(dir, { recursive: true, force: true })
})

function putLibrary(body) {
  return fetch(`${base}/api/library`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:4173' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

describe('host library API', () => {
  it('reports a missing library as empty', async () => {
    const response = await fetch(`${base}/api/library`)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true, exists: false, books: [] })
  })

  it('saves and reads books through GET/PUT with PUT allowed in CORS', async () => {
    const response = await putLibrary({ books: [{ id: 'book-1', pages: [] }] })
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({ ok: true, count: 1 })
    expect(body.bytes).toBeGreaterThan(0)
    expect(response.headers.get('access-control-allow-methods')).toContain('PUT')

    const read = await fetch(`${base}/api/library`)
    expect(await read.json()).toEqual({
      ok: true,
      exists: true,
      books: [{ id: 'book-1', pages: [] }],
    })
  })

  it('rejects malformed books and malformed JSON with 400', async () => {
    const notArray = await putLibrary({ books: 'nope' })
    expect(notArray.status).toBe(400)
    expect(await notArray.json()).toMatchObject({ ok: false })

    const invalidBook = await putLibrary({ books: [{ id: 'x' }] })
    expect(invalidBook.status).toBe(400)
    expect(await invalidBook.json()).toMatchObject({ ok: false })

    const invalidJson = await putLibrary('{ not json')
    expect(invalidJson.status).toBe(400)
    expect(await invalidJson.json()).toMatchObject({ ok: false })
  })

  it('returns a 500 error for a corrupt file instead of an empty library', async () => {
    await writeFile(path.join(dir, 'library.json'), 'oops', 'utf8')
    const response = await fetch(`${base}/api/library`)
    expect(response.status).toBe(500)
    expect(await response.json()).toMatchObject({ ok: false })
  })
})
