import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { BookSizePanel } from '../src/components/BookSizePanel.jsx'

describe('BookSizePanel', () => {
  it('renders the common presets and custom option', () => {
    const html = renderToStaticMarkup(
      <BookSizePanel size={{ preset: 'a4' }} onChange={() => {}} />,
    )
    expect(html).toContain('A4 竖版')
    expect(html).toContain('A5 竖版')
    expect(html).toContain('B5 竖版')
    expect(html).toContain('方形')
    expect(html).toContain('A4 横版')
    expect(html).toContain('自定义')
    expect(html).toContain('1456 × 2048px')
    expect(html).toContain('175 dpi')
  })

  it('shows the custom width/height inputs when the book uses a custom size', () => {
    const html = renderToStaticMarkup(
      <BookSizePanel size={{ preset: 'custom', widthMm: 160, heightMm: 200 }} onChange={() => {}} />,
    )
    expect(html).toContain('宽 (mm)')
    expect(html).toContain('高 (mm)')
    expect(html).toContain('value="160"')
    expect(html).toContain('value="200"')
  })
})
