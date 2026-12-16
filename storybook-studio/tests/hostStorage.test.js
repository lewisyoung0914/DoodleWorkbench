import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEMO_BOOK } from '../src/data/demo.js'
import {
  clearPendingBooks,
  fetchHostBooks,
  loadBooks,
  loadPendingBooks,
  markPendingBooks,
  normalizeBooks,
  saveBooks,
  saveHostBooks,
} from '../src/lib/storage.js'

const BASE = 'http://host.test/sprout-storybook'

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function stubHost() {
  vi.stubGlobal('window', { __SPROUT_DSH_API__: BASE, __SPROUT_HOST_LIBRARY__: true })
}

function stubHostWithStorage() {
  const store = new Map()
  const localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)) },
    removeItem: (key) => { store.delete(key) },
  }
  vi.stubGlobal('window', {
    __SPROUT_DSH_API__: BASE,
    __SPROUT_HOST_LIBRARY__: true,
    localStorage,
  })
  return { store, localStorage }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('host library client', () => {
  it('stays local when no host bridge is injected', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchHostBooks()).resolves.toMatchObject({ ok: false, books: [] })
    await expect(saveHostBooks([])).rejects.toThrow('宿主桥不可用')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('only uses host storage when the host library marker is present', async () => {
    vi.stubGlobal('window', { __SPROUT_DSH_API__: BASE })
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchHostBooks()).resolves.toMatchObject({ ok: false, books: [] })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('reads normalized books and the revision from the host', async () => {
    stubHost()
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      ok: true,
      exists: true,
      revision: 'rev-1',
      books: [
        null,
        {
          id: 'disk-1',
          title: '磁盘书',
          pages: [{ id: 'p1', text: '你好', scene: { setting: 'home' } }],
        },
      ],
    }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchHostBooks()
    expect(result.ok).toBe(true)
    expect(result.exists).toBe(true)
    expect(result.revision).toBe('rev-1')
    expect(result.books).toHaveLength(1)
    expect(result.books[0].id).toBe('disk-1')
    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE}/api/library`,
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('reports host errors instead of throwing', async () => {
    stubHost()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      jsonResponse({ ok: false, error: '作品库文件已损坏' }, 500),
    ))

    await expect(fetchHostBooks()).resolves.toMatchObject({
      ok: false,
      books: [],
      error: '作品库文件已损坏',
    })
  })

  it('times out a host read after the configured window', async () => {
    stubHost()
    vi.useFakeTimers()
    try {
      vi.stubGlobal('fetch', vi.fn((url, init) => new Promise((resolve, reject) => {
        init.signal.addEventListener('abort', () => {
          reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
        })
      })))
      const promise = fetchHostBooks()
      await vi.advanceTimersByTimeAsync(15000)
      await expect(promise).resolves.toMatchObject({ ok: false, error: '读取作品库超时' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('PUTs the library with its baseRevision and returns the new revision', async () => {
    stubHost()
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ ok: true, count: 1, bytes: 10, revision: 'rev-2' }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const books = [{ id: 'book-1', pages: [] }]

    await expect(saveHostBooks(books, 'rev-1')).resolves.toMatchObject({
      ok: true,
      count: 1,
      revision: 'rev-2',
    })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(`${BASE}/api/library`)
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body)).toEqual({ books, baseRevision: 'rev-1' })
  })

  it('surfaces a 409 conflict with the remote library', async () => {
    stubHost()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({
      ok: false,
      conflict: true,
      error: '作品库已在别处更新',
      exists: true,
      revision: 'rev-remote',
      books: [{ id: 'remote-1', pages: [] }],
    }, 409)))

    await expect(saveHostBooks([{ id: 'local-1', pages: [] }], 'rev-old')).rejects.toMatchObject({
      status: 409,
      conflict: true,
      remote: {
        exists: true,
        revision: 'rev-remote',
        books: [{ id: 'remote-1', pages: [] }],
      },
    })
  })

  it('throws when the host rejects a save', async () => {
    stubHost()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      jsonResponse({ ok: false, error: '作品库数据格式不正确' }, 400),
    ))

    await expect(saveHostBooks([{ id: 'x', pages: [] }], null)).rejects.toThrow('作品库数据格式不正确')
  })
})

describe('normalizeBooks', () => {
  it('drops malformed books and keeps valid ones', () => {
    const result = normalizeBooks([null, { pages: [] }, { id: 'ok', pages: [] }])
    expect(result.map((book) => book.id)).toEqual(['ok'])
  })
})

describe('local fallback and pending recovery', () => {
  it('does not seed localStorage when the host library is in use', () => {
    const { store } = stubHostWithStorage()
    const books = loadBooks()
    expect(books.map((book) => book.id)).toEqual([DEMO_BOOK.id])
    expect(store.has('sprout-storybook.books.v1')).toBe(false)
  })

  it('seeds localStorage when running without the host', () => {
    const { store } = stubHostWithStorage()
    window.__SPROUT_HOST_LIBRARY__ = false
    loadBooks()
    expect(store.has('sprout-storybook.books.v1')).toBe(true)
  })

  it('stores a pending marker alongside the browser mirror and clears it', () => {
    stubHostWithStorage()
    const books = [{ id: 'mirror-1', pages: [] }]
    expect(saveBooks(books)).toBe(true)
    expect(markPendingBooks('rev-1')).toBe(true)

    const pending = loadPendingBooks()
    expect(pending).toMatchObject({ baseRevision: 'rev-1' })
    expect(pending.books.map((book) => book.id)).toEqual(['mirror-1'])

    clearPendingBooks()
    expect(loadPendingBooks()).toBeNull()
  })
})
