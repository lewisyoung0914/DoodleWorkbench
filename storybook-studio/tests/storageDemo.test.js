import { describe, expect, it } from 'vitest'
import { DEMO_BOOK } from '../src/data/demo.js'
import { migrateDemoBook } from '../src/lib/storage.js'

describe('demo book migration', () => {
  it('replaces the old built-in demo without touching user books', () => {
    const books = [
      { id: 'demo-moon-postman', isDemo: true, pages: [] },
      { id: 'my-book', isDemo: false, pages: [] },
    ]
    const migrated = migrateDemoBook(books)
    expect(migrated[0].id).toBe(DEMO_BOOK.id)
    expect(migrated[0].pages.length).toBe(8)
    expect(migrated[1].id).toBe('my-book')
  })

  it('leaves a library without an old demo unchanged', () => {
    const books = [{ id: 'my-book', isDemo: false, pages: [] }]
    expect(migrateDemoBook(books)).toEqual(books)
  })
})
