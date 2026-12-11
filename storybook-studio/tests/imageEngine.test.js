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

  it('uses the page visual direction in the image prompt', () => {
    const page = { ...DEMO_BOOK.pages[0], visual: '近景，小满蹲下，双手托腮，阿团抬头' }
    const prompt = buildPageImagePrompt(DEMO_BOOK, page)
    expect(prompt).toContain('小满蹲下，双手托腮')
    // AI 已经写清场景时，不再把旧场景/旧道具拼进去，避免“山顶”配“小屋门前”和包裹。
    expect(prompt).not.toContain('小屋门前')
    expect(prompt).not.toContain('月亮')
  })

  it('falls back to short scene keywords when visual is missing', () => {
    const page = { ...DEMO_BOOK.pages[0], visual: '' }
    const prompt = buildPageImagePrompt(DEMO_BOOK, page)
    expect(prompt).toContain('小满')
    expect(prompt).toContain('夜晚')
    expect(prompt).not.toContain('小满和小猫阿团抬头看着')
  })
})
