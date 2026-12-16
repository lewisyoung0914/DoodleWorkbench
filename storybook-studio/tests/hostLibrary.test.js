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
    await expect(loadLibrary()).resolves.toEqual({ exists: false, books: [] })
  })

  it('round-trips books as versioned JSON on disk', async () => {
    const books = [{ id: 'book-1', pages: [], title: '测试书' }]
    const result = await saveLibrary(books)
    expect(result).toMatchObject({ count: 1 })
    expect(result.bytes).toBeGreaterThan(0)

    const saved = await loadLibrary()
    expect(saved.exists).toBe(true)
    expect(saved.books).toEqual(books)

    const raw = JSON.parse(await readFile(libraryPath(), 'utf8'))
    expect(raw.version).toBe(1)
    expect(raw.updatedAt).toEqual(expect.any(String))
    expect(raw.books).toEqual(books)
  })

  it('rejects malformed books before writing', async () => {
    await expect(saveLibrary({})).rejects.toMatchObject({ status: 400 })
    await expect(saveLibrary([{ id: 'x' }])).rejects.toMatchObject({ status: 400 })
    await expect(saveLibrary([{ id: 'x', pages: 'nope' }])).rejects.toMatchObject({ status: 400 })
    await expect(loadLibrary()).resolves.toEqual({ exists: false, books: [] })
  })

  it('refuses to read a corrupt library file and leaves it intact', async () => {
    const broken = '{ not json'
    await writeFile(libraryPath(), broken, 'utf8')
    await expect(loadLibrary()).rejects.toMatchObject({ status: 500 })
    expect(await readFile(libraryPath(), 'utf8')).toBe(broken)
  })

  it('serializes writes so the last call wins without temp leftovers', async () => {
    await Promise.all([
      saveLibrary([{ id: 'a', pages: [] }]),
      saveLibrary([{ id: 'b', pages: [] }]),
    ])
    const saved = await loadLibrary()
    expect(saved.books).toEqual([{ id: 'b', pages: [] }])
    expect(await readdir(dir)).toEqual(['library.json'])
  })
})
