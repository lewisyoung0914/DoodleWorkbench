import { describe, expect, it } from 'vitest'
import { ageProfile } from '../src/data/ages.js'
import { generateStory, regenerateStoryFromBook } from '../src/lib/storyEngine.js'

const IDEA = '一只小蜗牛想去山顶看日出，它走得很慢，但一直没有停下'

describe('page count', () => {
  it('defaults by age band', () => {
    const young = generateStory({ idea: IDEA, age: '3-5' })
    expect(young.pages).toHaveLength(6)
    expect(young.pages.every((page) => (
      (page.text.match(/“/g) || []).length === (page.text.match(/”/g) || []).length
    ))).toBe(true)
    expect(generateStory({ idea: IDEA, age: '5-7' }).pages).toHaveLength(8)
    expect(generateStory({ idea: IDEA, age: '7-10' }).pages).toHaveLength(10)
    expect(ageProfile('3-5').defaultPages).toBe(6)
    expect(ageProfile('5-7').defaultPages).toBe(8)
    expect(ageProfile('7-10').defaultPages).toBe(10)
  })

  it('respects every manual count from 6 to 12', () => {
    for (let count = 6; count <= 12; count += 1) {
      const book = generateStory({ idea: IDEA, age: '5-7', pageCount: count })
      expect(book.pages).toHaveLength(count)
      expect(new Set(book.pages.map((page) => page.id)).size).toBe(count)
      expect(book.pages.every((page) => Boolean(page.text.trim()))).toBe(true)
      expect(book.pages.every((page) => page.text.trim() !== '”')).toBe(true)
      expect(book.pages.every((page) => (
        (page.text.match(/“/g) || []).length === (page.text.match(/”/g) || []).length
      ))).toBe(true)
    }
  })

  it('clamps manual counts into the supported range', () => {
    expect(generateStory({ idea: IDEA, age: '5-7', pageCount: 2 }).pages).toHaveLength(6)
    expect(generateStory({ idea: IDEA, age: '5-7', pageCount: 20 }).pages).toHaveLength(12)
  })

  it('keeps the page count when regenerating', () => {
    const book = generateStory({ idea: IDEA, age: '7-10', pageCount: 12 })
    expect(regenerateStoryFromBook(book, 5).pages).toHaveLength(12)
  })

  it('keeps the chosen trim size when generating and regenerating', () => {
    const book = generateStory({ idea: IDEA, age: '5-7', size: { preset: 'a4-landscape' } })
    expect(book.size).toEqual({ preset: 'a4-landscape', widthMm: 297, heightMm: 210 })
    expect(regenerateStoryFromBook(book, 5).size).toEqual(book.size)
  })
})
