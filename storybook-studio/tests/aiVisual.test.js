import { describe, expect, it } from 'vitest'
import { cleanVisual, normalizeAIPages } from '../src/lib/ai.js'

describe('AI visual direction', () => {
  it('maps text and visual from AI pages', () => {
    const book = { pages: [{ id: 'p1', text: '旧文字', scene: { description: '旧描述' } }] }
    const pages = normalizeAIPages(book, [{ text: '新文字', visual: '中景，小满托腮，眼睛睁大' }])
    expect(pages[0].text).toBe('新文字')
    expect(pages[0].visual).toBe('中景，小满托腮，眼睛睁大')
  })

  it('keeps the old page when visual is missing', () => {
    const page = { id: 'p1', text: '旧文字' }
    const pages = normalizeAIPages({ pages: [page] }, [{ text: '新文字' }])
    expect(pages[0]).toMatchObject({ text: '新文字' })
    expect(pages[0].visual).toBeUndefined()
  })

  it('cleans newlines, quotes and trailing full stops from visual', () => {
    expect(cleanVisual('“中景，\n小满托腮。”')).toBe('中景，小满托腮')
  })

  it('updates scene metadata from the AI visual', () => {
    const book = { pages: [{ id: 'p1', scene: { setting: 'home', time: 'day' } }] }
    const pages = normalizeAIPages(book, [{ visual: '远景，山顶，清晨，薄雾' }])
    expect(pages[0].scene.setting).toBe('mountain')
    expect(pages[0].scene.time).toBe('day')
  })
})
