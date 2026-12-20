import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BOOK_SIZE,
  aspectLabel,
  bookAspectVars,
  bookSizeStyle,
  describeImageCanvas,
  imagePixelsForSize,
  normalizeBookSize,
  sameAspect,
  validateCustomSize,
} from '../src/data/sizes.js'

describe('book sizes', () => {
  it('falls back to the 4:5 picture book for old books', () => {
    expect(normalizeBookSize(undefined)).toEqual(DEFAULT_BOOK_SIZE)
    expect(normalizeBookSize({})).toEqual(DEFAULT_BOOK_SIZE)
  })

  it('keeps known presets and validates custom dimensions', () => {
    expect(normalizeBookSize({ preset: 'a4' })).toEqual({ preset: 'a4', widthMm: 210, heightMm: 297 })
    expect(validateCustomSize(100, 100)).toBe('')
    expect(validateCustomSize(79, 100)).toContain('80–420')
    expect(validateCustomSize(100, 300)).toContain('1:2')
    expect(normalizeBookSize({ preset: 'custom', widthMm: 150, heightMm: 200 }))
      .toEqual({ preset: 'custom', widthMm: 150, heightMm: 200 })
  })

  it('computes 300dpi pixel sizes within the 2048px host cap', () => {
    expect(imagePixelsForSize(DEFAULT_BOOK_SIZE)).toMatchObject({
      width: 1632,
      height: 2048,
      dpi: 280,
      capped: true,
    })
    expect(imagePixelsForSize({ preset: 'a4' })).toMatchObject({
      width: 1456,
      height: 2048,
      dpi: 175,
      capped: true,
    })
    expect(imagePixelsForSize({ preset: 'square' })).toMatchObject({ width: 2048, height: 2048 })
    expect(imagePixelsForSize({ preset: 'a4-landscape' })).toMatchObject({ width: 2048, height: 1456 })
    const small = imagePixelsForSize({ preset: 'custom', widthMm: 100, heightMm: 100 })
    expect(small).toMatchObject({ width: 1184, height: 1184, dpi: 300, capped: false })
  })

  it('describes the canvas and aspect for prompts and UI', () => {
    expect(describeImageCanvas(DEFAULT_BOOK_SIZE)).toBe('竖版四比五')
    expect(describeImageCanvas({ preset: 'square' })).toBe('方形一比一')
    expect(describeImageCanvas({ preset: 'a4-landscape' })).toContain('横版')
    expect(describeImageCanvas({ preset: 'a5' })).toContain('竖版')
    expect(aspectLabel({ preset: 'square' })).toBe('1:1')
    expect(aspectLabel(DEFAULT_BOOK_SIZE)).toBe('4:5')
  })

  it('compares aspect ratios and exposes CSS helpers', () => {
    expect(sameAspect({ widthMm: 148, heightMm: 185 }, { preset: 'custom', widthMm: 160, heightMm: 200 })).toBe(true)
    expect(sameAspect({ preset: 'a5' }, { preset: 'a4' })).toBe(true)
    expect(sameAspect({ widthMm: 148, heightMm: 185 }, { preset: 'square' })).toBe(false)
    expect(bookSizeStyle({ preset: 'a4-landscape' })).toEqual({ aspectRatio: '297 / 210' })
    expect(bookAspectVars({ preset: 'square' })).toMatchObject({
      '--book-aspect': '210 / 210',
      '--book-spread-ratio': '2',
    })
  })
})
