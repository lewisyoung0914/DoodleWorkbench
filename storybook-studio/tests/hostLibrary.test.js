import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { libraryPath, loadLibrary, saveLibrary } from '../../dsh-sprout-storybook/host/library.js'

let dir

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'sprout-library-'))
  process.env.SPROUT_LIBRARY_DIR = dir
})

afterEach(async () => {
  delete process.env.SPROUT_LIBRARY_DIR
  await rm(dir, { recursive: true, force: true })
})

describe('host library storage', () => {
  it('reports a missing library without creating files', async () => {
    expect(libraryPath()).toBe(path.join(dir, 'library.json'))
    await expect(loadLibrary()).resolves.toEqual({ exists: false, books: [], revision: null })
  })

  it('round-trips books as versioned JSON and returns a content revision', async () => {
    const books = [{ id: 'book-1', pages: [], title: '测试书' }]
    const result = await saveLibrary(books, { baseRevision: null })
    expect(result).toMatchObject({ count: 1 })
    expect(result.bytes).toBeGreaterThan(0)
    expect(result.revision).toEqual(expect.any(String))

    const saved = await loadLibrary()
    expect(saved.exists).toBe(true)
    expect(saved.books).toEqual(books)
    expect(saved.revision).toBe(result.revision)

    const raw = JSON.parse(await readFile(libraryPath(), 'utf8'))
    expect(raw.version).toBe(1)
    expect(raw.updatedAt).toEqual(expect.any(String))
    expect(raw.books).toEqual(books)
  })

  it('rejects malformed books before writing', async () => {
    await expect(saveLibrary({}, { baseRevision: null })).rejects.toMatchObject({ status: 400 })
    await expect(saveLibrary([{ id: 'x' }], { baseRevision: null })).rejects.toMatchObject({ status: 400 })
    await expect(saveLibrary([{ id: 'x', pages: 'nope' }], { baseRevision: null })).rejects.toMatchObject({ status: 400 })
    await expect(loadLibrary()).resolves.toEqual({ exists: false, books: [], revision: null })
  })

  it('rejects a stale baseRevision and reports the current library', async () => {
    const first = await saveLibrary([{ id: 'a', pages: [] }], { baseRevision: null })
    const second = await saveLibrary([{ id: 'b', pages: [] }], { baseRevision: first.revision })

    await expect(
      saveLibrary([{ id: 'stale', pages: [] }], { baseRevision: first.revision }),
    ).rejects.toMatchObject({
      status: 409,
      conflict: true,
      remote: {
        exists: true,
        books: [{ id: 'b', pages: [] }],
        revision: second.revision,
      },
    })

    const saved = await loadLibrary()
    expect(saved.books).toEqual([{ id: 'b', pages: [] }])
  })

  it('creates only when the library is missing and serializes competing creates', async () => {
    const results = await Promise.allSettled([
      saveLibrary([{ id: 'a', pages: [] }], { baseRevision: null }),
      saveLibrary([{ id: 'b', pages: [] }], { baseRevision: null }),
    ])
    const fulfilled = results.filter((result) => result.status === 'fulfilled')
    const rejected = results.filter((result) => result.status === 'rejected')
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(rejected[0].reason).toMatchObject({ status: 409, conflict: true })

    const saved = await loadLibrary()
    expect(saved.books).toHaveLength(1)
    expect(saved.revision).toBe(rejected[0].reason.remote.revision)
  })

  it('refuses to read a corrupt library file and leaves it intact', async () => {
    const broken = '{ not json'
    await writeFile(libraryPath(), broken, 'utf8')
    await expect(loadLibrary()).rejects.toMatchObject({ status: 500 })
    expect(await readFile(libraryPath(), 'utf8')).toBe(broken)
  })

  it('validates every book and the format version on load without touching the file', async () => {
    const malformedBook = JSON.stringify({ version: 1, books: [{ id: 'x' }] })
    await writeFile(libraryPath(), malformedBook, 'utf8')
    await expect(loadLibrary()).rejects.toMatchObject({ status: 500 })
    expect(await readFile(libraryPath(), 'utf8')).toBe(malformedBook)

    const futureVersion = JSON.stringify({ version: 99, books: [] })
    await writeFile(libraryPath(), futureVersion, 'utf8')
    await expect(loadLibrary()).rejects.toMatchObject({ status: 500 })
    expect(await readFile(libraryPath(), 'utf8')).toBe(futureVersion)
  })

  it('serializes writes so the last call wins without temp leftovers', async () => {
    const first = await saveLibrary([{ id: 'a', pages: [] }], { baseRevision: null })
    const second = await saveLibrary([{ id: 'b', pages: [] }], { baseRevision: first.revision })
    expect(second.revision).not.toBe(first.revision)

    const saved = await loadLibrary()
    expect(saved.books).toEqual([{ id: 'b', pages: [] }])
    expect(await readdir(dir)).toEqual(['library.json'])
  })
})
