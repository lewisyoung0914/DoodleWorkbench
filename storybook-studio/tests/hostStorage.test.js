import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchHostBooks, normalizeBooks, saveHostBooks } from '../src/lib/storage.js'

const BASE = 'http://host.test/sprout-storybook'

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubHost() {
  vi.stubGlobal('window', { __SPROUT_DSH_API__: BASE, __SPROUT_HOST_LIBRARY__: true })
}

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

  it('reads and normalizes books from the host', async () => {
    stubHost()
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      ok: true,
      exists: true,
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

  it('PUTs the whole library to the host', async () => {
    stubHost()
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ ok: true, count: 1, bytes: 10 }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const books = [{ id: 'book-1', pages: [] }]

    await expect(saveHostBooks(books)).resolves.toMatchObject({ ok: true, count: 1 })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(`${BASE}/api/library`)
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body)).toEqual({ books })
  })

  it('throws when the host rejects a save', async () => {
    stubHost()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      jsonResponse({ ok: false, error: '作品库数据格式不正确' }, 400),
    ))

    await expect(saveHostBooks([{ id: 'x', pages: [] }])).rejects.toThrow('作品库数据格式不正确')
  })
})

describe('normalizeBooks', () => {
  it('drops malformed books and keeps valid ones', () => {
    const result = normalizeBooks([null, { pages: [] }, { id: 'ok', pages: [] }])
    expect(result.map((book) => book.id)).toEqual(['ok'])
  })
})
