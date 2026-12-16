import { describe, expect, it } from 'vitest'
import { mergeLibraries } from '../src/lib/libraryMerge.js'

const book = (id, updatedAt, title = id) => ({ id, title, updatedAt, pages: [] })

describe('mergeLibraries', () => {
  it('keeps a book created remotely while a local edit is saved', () => {
    const base = [book('a', '2026-01-01T00:00:00.000Z')]
    const local = [book('a', '2026-01-02T00:00:00.000Z', 'a-local')]
    const remote = [
      book('a', '2026-01-01T00:00:00.000Z'),
      book('b', '2026-01-01T01:00:00.000Z'),
    ]

    const merged = mergeLibraries(base, local, remote)
    expect(merged.map((item) => [item.id, item.title])).toEqual([
      ['a', 'a-local'],
      ['b', 'b'],
    ])
  })

  it('keeps both additions from local and remote', () => {
    const merged = mergeLibraries([], [book('local', '2026-01-01T00:00:00.000Z')], [
      book('remote', '2026-01-01T00:00:00.000Z'),
    ])
    expect(merged.map((item) => item.id).sort()).toEqual(['local', 'remote'])
  })

  it('lets the newer edit win when both sides changed the same book', () => {
    const base = [book('a', '2026-01-01T00:00:00.000Z')]
    const local = [book('a', '2026-01-03T00:00:00.000Z', 'a-local')]
    const remote = [book('a', '2026-01-02T00:00:00.000Z', 'a-remote')]

    expect(mergeLibraries(base, local, remote)[0].title).toBe('a-local')
    expect(mergeLibraries(base, remote, local)[0].title).toBe('a-local')
  })

  it('honors a local deletion only when the book is unchanged remotely', () => {
    const base = [
      book('deleted', '2026-01-01T00:00:00.000Z'),
      book('edited-elsewhere', '2026-01-01T00:00:00.000Z'),
    ]
    const local = []
    const remote = [
      book('edited-elsewhere', '2026-01-02T00:00:00.000Z', 'remote-new'),
      book('remote-added', '2026-01-01T00:00:00.000Z'),
    ]

    const merged = mergeLibraries(base, local, remote)
    expect(merged.map((item) => item.id).sort()).toEqual(['edited-elsewhere', 'remote-added'])
  })
})
