import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import http from 'node:http'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { handleApi } from '../../dsh-sprout-storybook/host/api.js'

let dir
let servers = []
let base

async function createServer(options) {
  const server = http.createServer((req, res) => {
    Promise.resolve(handleApi({}, req, res, '', options)).catch((error) => {
      res.statusCode = 500
      res.end(error?.message || 'error')
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  servers.push(server)
  return `http://127.0.0.1:${server.address().port}`
}

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'sprout-api-'))
  process.env.SPROUT_LIBRARY_DIR = dir
  servers = []
  base = await createServer()
})

afterEach(async () => {
  delete process.env.SPROUT_LIBRARY_DIR
  delete process.env.SPROUT_LIBRARY_MAX_BYTES
  for (const server of servers) {
    server.closeAllConnections?.()
    await new Promise((resolve) => server.close(resolve))
  }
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
  it('reports a missing library as empty with a null revision', async () => {
    const response = await fetch(`${base}/api/library`)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true, exists: false, books: [], revision: null })
  })

  it('creates and reads books through GET/PUT with PUT allowed in CORS', async () => {
    const response = await putLibrary({ books: [{ id: 'book-1', pages: [] }], baseRevision: null })
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({ ok: true, count: 1 })
    expect(body.bytes).toBeGreaterThan(0)
    expect(body.revision).toEqual(expect.any(String))
    expect(response.headers.get('access-control-allow-methods')).toContain('PUT')

    const read = await fetch(`${base}/api/library`)
    expect(await read.json()).toEqual({
      ok: true,
      exists: true,
      books: [{ id: 'book-1', pages: [] }],
      revision: body.revision,
    })
  })

  it('returns 409 with the current library when baseRevision is stale', async () => {
    const created = await (await putLibrary({
      books: [{ id: 'book-1', pages: [] }],
      baseRevision: null,
    })).json()

    const stale = await putLibrary({
      books: [{ id: 'stale', pages: [] }],
      baseRevision: 'not-the-current-revision',
    })
    expect(stale.status).toBe(409)
    expect(await stale.json()).toMatchObject({
      ok: false,
      conflict: true,
      books: [{ id: 'book-1', pages: [] }],
      revision: created.revision,
    })

    const read = await fetch(`${base}/api/library`)
    expect((await read.json()).books).toEqual([{ id: 'book-1', pages: [] }])
  })

  it('rejects malformed books, missing baseRevision and malformed JSON with 400', async () => {
    const notArray = await putLibrary({ books: 'nope', baseRevision: null })
    expect(notArray.status).toBe(400)
    expect(await notArray.json()).toMatchObject({ ok: false })

    const invalidBook = await putLibrary({ books: [{ id: 'x' }], baseRevision: null })
    expect(invalidBook.status).toBe(400)
    expect(await invalidBook.json()).toMatchObject({ ok: false })

    const missingRevision = await putLibrary({ books: [] })
    expect(missingRevision.status).toBe(400)
    expect(await missingRevision.json()).toMatchObject({ ok: false })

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

  it('answers 413 for oversized bodies and keeps serving', async () => {
    process.env.SPROUT_LIBRARY_MAX_BYTES = '1024'
    const response = await putLibrary({
      books: [{ id: 'big', pages: [], title: 'x'.repeat(4096) }],
      baseRevision: null,
    })
    expect(response.status).toBe(413)
    expect(await response.json()).toMatchObject({ ok: false })

    const health = await fetch(`${base}/api/health`)
    expect(health.status).toBe(200)
  })

  it('can disable the library route on the unauthenticated bridge', async () => {
    const disabledBase = await createServer({ library: false })
    const response = await fetch(`${disabledBase}/api/library`)
    expect(response.status).toBe(404)

    const health = await fetch(`${disabledBase}/api/health`)
    expect(health.status).toBe(200)
  })

  it('rejects the opaque null origin on library routes', async () => {
    const read = await fetch(`${base}/api/library`, { headers: { origin: 'null' } })
    expect(read.status).toBe(403)

    const write = await fetch(`${base}/api/library`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', origin: 'null' },
      body: JSON.stringify({ books: [], baseRevision: null }),
    })
    expect(write.status).toBe(403)
  })
})
