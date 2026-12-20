import { describe, expect, it } from 'vitest'
import { buildStandaloneHTML, escapeHtml } from '../src/lib/exportBook.js'
import { generateStory } from '../src/lib/storyEngine.js'

describe('exportBook', () => {
  const book = generateStory({ idea: '小狐狸和月亮交换了一盏灯', childName: '小满', age: '5-7' })

  it('escapes user supplied text in the standalone book', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;')
    const evil = { ...book, title: '<img src=x onerror=alert(1)>' }
    const html = buildStandaloneHTML(evil)
    expect(html).not.toContain('<img src=x onerror=alert(1)>')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })

  it('builds a self-contained HTML picture book with all pages and styles', () => {
    const html = buildStandaloneHTML(book)
    expect(html).toContain('<!doctype html>')
    expect(html).toContain(book.title)
    expect(html).toContain('AI 插画待生成')
    expect((html.match(/<article class="page">/g) || []).length).toBe(book.pages.length)
    expect(html).not.toMatch(/<img[^>]+src="https?:/)
  })

  it('embeds AI illustrations as data URLs instead of remote links', () => {
    const withArt = {
      ...book,
      coverImage: 'data:image/jpeg;base64,COVER',
      pages: book.pages.map((page) => ({ ...page, image: 'data:image/jpeg;base64,PAGE' })),
    }
    const html = buildStandaloneHTML(withArt)
    expect(html).toContain('data:image/jpeg;base64,COVER')
    expect(html).toContain('data:image/jpeg;base64,PAGE')
    expect(html).not.toMatch(/<img[^>]+src="https?:/)
  })

  it('contains print rules for a browser-generated PDF', () => {
    const html = buildStandaloneHTML(book, { autoPrint: true })
    expect(html).toContain('@page')
    expect(html).toContain('window.print()')
  })

  it('uses the chosen trim size for layout and the print page', () => {
    const square = { ...book, size: { preset: 'square', widthMm: 210, heightMm: 210 } }
    const html = buildStandaloneHTML(square, { autoPrint: true })
    expect(html).toContain('@page{size:210mm 210mm;margin:0}')
    expect(html).toContain('.page{position:relative;aspect-ratio:210 / 210;')
    expect(html).toContain('height:210mm')
  })
})
