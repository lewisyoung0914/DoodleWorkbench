import { describe, expect, it } from 'vitest'
import { DEMO_BOOK } from '../src/data/demo.js'
import { buildPageImagePrompt } from '../src/lib/imageEngine.js'

describe('buildPageImagePrompt', () => {
  it('asks for a full-bleed page instead of reserved blank space', () => {
    const page = DEMO_BOOK.pages[0]
    const prompt = buildPageImagePrompt(DEMO_BOOK, page)
    expect(prompt).not.toMatch(/右侧留白|下方留白|留白/)
    expect(prompt).toContain('满构图')
    expect(prompt).toContain('画面铺满')
  })
})
