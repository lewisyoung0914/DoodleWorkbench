import { describe, expect, it } from 'vitest'
import { generateStory, reinterpretScene } from '../src/lib/storyEngine.js'
import { recommendStyle } from '../src/data/styles.js'

describe('generateStory', () => {
  it('turns a one-line idea into an eight-page picture book', () => {
    const book = generateStory({
      idea: '一只怕黑的小恐龙，想在今晚找到自己的勇气',
      childName: '小满',
      age: '5-7',
    })

    expect(book.pages).toHaveLength(8)
    expect(book.title.length).toBeGreaterThan(0)
    expect(book.author).toBe('小满')
    expect(book.theme).toBe('brave')
    expect(book.pages.every((page) => page.text.length > 10)).toBe(true)
    expect(book.pages.every((page) => page.scene && page.scene.description)).toBe(true)
    expect(book.pages.every((page) => page.artSeed > 0)).toBe(true)
  })

  it('keeps the detected hero and companion coherent across pages', () => {
    const book = generateStory({
      idea: '小狐狸捡到一支会画梦的画笔，想给生病的月亮画一个朋友',
      age: '7-10',
    })

    expect(book.pages[0].scene.heroKind).toBe('fox')
    expect(book.pages.every((page) => page.scene.heroKind === 'fox')).toBe(true)
    expect(book.pages.every((page) => Boolean(page.scene.companionKind))).toBe(true)
    expect(book.pages.some((page) => page.text.includes('小狐狸'))).toBe(true)
  })

  it('detects a night story, then applies the age style bias', () => {
    const book = generateStory({ idea: '月亮忘记怎么发光了，我和小猫去帮它', age: '5-7' })
    expect(book.theme).toBe('light')
    expect(recommendStyle('light', 'night')).toBe('dream')
    // 5–7 岁的画风偏好会把 dream 换成这个年龄段更合适的四种气质之一。
    expect(['watercolor', 'gouache', 'pencil', 'collage']).toContain(book.styleId)
  })

  it('is stable for the same idea and variant', () => {
    const input = { idea: '会飞的鲸鱼带我去云朵学校', age: '5-7' }
    const first = generateStory(input, { variant: 3 })
    const second = generateStory(input, { variant: 3 })
    expect(second.title).toBe(first.title)
    expect(second.pages.map((page) => page.text)).toEqual(first.pages.map((page) => page.text))
  })

  it('keeps a journey idea on its own road instead of falling back to a magic parcel', () => {
    const book = generateStory({ idea: '一只小蜗牛想去山顶看日出，可是它走得太慢了', age: '5-7' })
    expect(book.theme).toBe('journey')
    expect(book.pages[0].text).toContain('去山顶看日出')
    expect(book.pages[6].text).toContain('太阳')
    expect(book.pages[0].text).toContain('小蜗牛')
    expect(book.pages[7].text).toContain('小蜗牛')
  })

  it('supports first-person ideas without losing the child narrator', () => {
    const book = generateStory({ idea: '我和小猫在雨伞下发现了一颗想去看海的小星星', age: '5-7' })
    expect(book.pages[0].text.startsWith('我')).toBe(true)
    expect(book.pages[0].scene.companionKind).toBe('cat')
  })
})

describe('reinterpretScene', () => {
  it('changes setting, light and props from an edited illustration description', () => {
    const scene = reinterpretScene('夜晚的海边，一轮月亮，星星落在发光的小溪里', {
      setting: 'garden',
      time: 'day',
      props: ['flowers'],
    })
    expect(scene.setting).toBe('ocean')
    expect(scene.time).toBe('night')
    expect(scene.props).toContain('moon')
    expect(scene.props).toContain('stars')
    expect(scene.props).toContain('stream')
  })
})
