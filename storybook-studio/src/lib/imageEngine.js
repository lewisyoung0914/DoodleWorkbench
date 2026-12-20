import { dshApiBase } from './ai.js'
import { getStyle } from '../data/styles.js'
import { describeImageCanvas, imagePixelsForSize } from '../data/sizes.js'
import { KIND_LABELS } from '../data/wizard.js'
import { getOption, getScene } from './wizard.js'
import { ageProfile } from '../data/ages.js'

const SETTING_LABELS = {
  home: '小屋门前',
  garden: '花园',
  forest: '森林',
  sky: '云层之上',
  space: '星空',
  ocean: '海边',
  mountain: '山谷',
  city: '城市',
}

const TIME_LABELS = {
  day: '白天',
  dusk: '黄昏',
  night: '夜晚',
}

const PROP_WORDS = {
  moon: '月亮',
  stars: '星星',
  cloud: '灰云',
  clouds: '云朵',
  lantern: '灯笼',
  lamp: '暖灯',
  scarf: '红围巾',
  umbrella: '小雨伞',
  kite: '风筝',
  boat: '纸船',
  brush: '画笔',
  jar: '星星罐',
  cake: '蜂蜜饼',
  parcel: '小包裹',
  shell: '小海螺',
  balloon: '红气球',
  stream: '小溪',
  paper: '画纸',
  candy: '糖果',
  sun: '太阳',
  flowers: '野花',
  mushroom: '蘑菇',
  firefly: '萤火虫',
}

export const IMAGE_MODEL = 'qwen-image-3.0-pro'

const NEGATIVE_WORDS = [
  '文字', '字母', '水印', '签名', '边框', '白边', '空白边缘', '分镜格',
  '低分辨率', '模糊', '畸形肢体', '多余手指', '恐怖', '暴力', '成人内容',
  '3D塑料感', '照片写实', '过饱和',
]

const NEGATIVE_PROMPT = NEGATIVE_WORDS.join('，')
// 气泡模式允许画面里出现指定的那一句，其余文字仍然禁止
const NEGATIVE_PROMPT_BUBBLE = NEGATIVE_WORDS.filter((word) => word !== '文字').join('，')

export async function fetchImageCapability() {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(`${dshApiBase()}/api/image/models`, {
      method: 'GET',
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!response.ok) throw new Error(`AI 画图服务返回 ${response.status}`)
    return await response.json()
  } catch (error) {
    if (error.name === 'AbortError') {
      return { ok: false, ready: false, models: [], error: 'AI 画图服务连接超时' }
    }
    return { ok: false, ready: false, models: [], error: error.message || '无法连接 AI 画图服务' }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * 一页的对话内容：优先用作者填的「对白」，其次取正文引号里的话，
 * 最后退到第一小句（只收短句，气泡里放不下长句）。
 */
export function dialogueOf(page) {
  const typed = String(page?.dialogue || '').trim()
  if (typed) return typed.slice(0, 14)
  const text = String(page?.text || '')
  const quoted = text.match(/[「“"]([^」”"]{2,14})[」”"]/)
  if (quoted) return quoted[1]
  const firstClause = text.split(/[，。！？；：]/)[0].trim()
  return firstClause.length >= 2 && firstClause.length <= 12 ? firstClause : ''
}

export function cleanVisual(value) {
  return String(value || '')
    .replace(/[“”"「」『』]/g, '')
    .replace(/[\r\n]+/g, '，')
    .replace(/[。；;]/g, '，')
    .replace(/\s+/g, ' ')
    .replace(/，{2,}/g, '，')
    .replace(/^，|，$/g, '')
    .trim()
    .slice(0, 180)
}

/** 没有 AI 画面描述时，用角色、场景、道具拼一组短词，绝不把整页故事正文塞进画面。 */
export function buildPageVisual(book, page) {
  const direct = cleanVisual(page?.visual)
  if (direct) return direct
  const character = book.character || {}
  const index = Math.max(0, book.pages?.findIndex((item) => item.id === page.id) || 0)
  const shot = ['中景', '俯视', '近景', '低机位'][index % 4]
  const settingText = [
    TIME_LABELS[page.scene?.time] || '白天',
    SETTING_LABELS[page.scene?.setting] || '户外',
  ].join('，')
  const propWords = (page.scene?.props || [])
    .map((prop) => PROP_WORDS[prop] || prop)
    .filter(Boolean)
    .slice(0, 4)
  return [
    shot,
    `${character.name || '小主角'}站在${SETTING_LABELS[page.scene?.setting] || '画面里'}`,
    '表情自然，看向前方',
    character.companionName ? `${character.companionName}陪在旁边` : '',
    ...propWords,
    settingText,
    '画面铺满',
    page.scene?.time === 'night' ? '月光' : page.scene?.time === 'dusk' ? '暖光' : '自然光',
  ].filter(Boolean).join('，')
}

export function buildPageImagePrompt(book, page, { cover = false } = {}) {
  const style = getStyle(book.styleId)
  const scene = getScene(book.wizard?.sceneKey)
  const soul = book.wizard?.soul || {}
  const emotion = getOption('emotion', soul.emotion)
  const color = getOption('color', soul.color)
  const character = book.character || {}
  const index = Math.max(0, book.pages?.findIndex((item) => item.id === page.id) || 0)
  const composition = [
    '中景，主角偏左',
    '俯视，主角偏右，前景引导线',
    '近景，主角占三分之一，背景呼吸感',
    '低机位，主角居中，树冠包围',
  ][index % 4]
  const settingText = [
    TIME_LABELS[page.scene?.time] || '白天',
    SETTING_LABELS[page.scene?.setting] || scene.label,
  ].join('，')
  const propWords = (page.scene?.props || [])
    .map((prop) => PROP_WORDS[prop] || prop)
    .filter(Boolean)
    .slice(0, 4)
  const companion = character.companionName
    ? [character.companionName, KIND_LABELS[character.companionKind] || '小动物', `标志色${character.companionColor || '暖黄色'}`]
    : []
  const hasVisual = Boolean(cleanVisual(page.visual))
  const visualText = buildPageVisual(book, page)
  const bubble = !cover && book.textMode === 'bubble' ? dialogueOf(page) : ''
  return [
    '儿童绘本插画',
    `${book.age || '5-7'}岁`,
    ageProfile(book.age).artNote.replace(/。$/, ''),
    '同一人物（严格）：脸型、发型、体型、服装与配色必须与参考图完全一致，只允许表情、姿势和光线变化，禁止重新设计角色',
    style.name,
    character.name || '小主角',
    KIND_LABELS[character.kind] || '小孩',
    character.signature || '固定的标志特征',
    character.outfit || '固定的服装',
    `主色${character.color || '暖色'}`,
    ...companion,
    visualText,
    ...(hasVisual ? [] : [settingText, ...propWords]),
    emotion.label,
    color.label,
    composition,
    cover ? `封面，${describeImageCanvas(book.size)}，主角近景，环境围绕，满构图，画面铺满` : `单页，${describeImageCanvas(book.size)}，满构图，画面铺满，不要白边`,
    '手绘笔触',
    '纸张纹理',
    '自然光',
    '不写实',
    '不3D',
    bubble
      ? `画面里画一个手绘对话气泡，气泡内用手写体写这一句：“${bubble}”，只出现这几个字，笔画清楚、字号够大，不要写别的文字`
      : '',
  ].filter(Boolean).join('，')
}

export async function generateAIImage({
  prompt,
  model = IMAGE_MODEL,
  seed,
  referenceImage,
  signal,
  negativePrompt,
  size = { width: 1024, height: 1280 },
}) {
  const width = Number(size?.width) || 1024
  const height = Number(size?.height) || 1280
  const response = await fetch(`${dshApiBase()}/api/image`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      negativePrompt: negativePrompt || NEGATIVE_PROMPT,
      model,
      size: `${width}x${height}`,
      ...(referenceImage ? { referenceImage } : {}),
      ...(Number.isInteger(seed) ? { seed } : {}),
    }),
    signal,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || !data.ok) {
    throw new Error(data.error || `AI 画图失败 ${response.status}`)
  }
  if (!data.dataUrl) throw new Error('AI 没有返回图片')
  return data
}

/** Crop to the book's aspect ratio and encode to a JPEG sized for the current book. */
export function compressIllustration(dataUrl, { width = 800, height = 1000, quality = 0.82 } = {}) {
  return new Promise((resolve) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      try {
        const sourceRatio = image.width / image.height
        const targetRatio = width / height
        let sx = 0
        let sy = 0
        let sw = image.width
        let sh = image.height
        if (sourceRatio > targetRatio) {
          sw = Math.round(image.height * targetRatio)
          sx = Math.round((image.width - sw) / 2)
        } else if (sourceRatio < targetRatio) {
          sh = Math.round(image.width / targetRatio)
          sy = Math.round((image.height - sh) / 2)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        context.drawImage(image, sx, sy, sw, sh, 0, 0, width, height)
        const compressed = canvas.toDataURL('image/jpeg', quality)
        resolve(compressed.length > 64 ? compressed : dataUrl)
      } catch {
        resolve(dataUrl)
      }
    }
    image.onerror = () => resolve(dataUrl)
    image.src = dataUrl
  })
}

export function buildCharacterSheetPrompt(book) {
  const style = getStyle(book.styleId)
  const character = book.character || {}
  return [
    '角色设定图',
    '儿童绘本',
    style.name,
    character.name || '小主角',
    KIND_LABELS[character.kind] || '小孩',
    character.signature || '固定的标志特征',
    character.outfit || '固定的服装',
    `主色${character.color || '暖色'}`,
    '正面全身',
    '简单奶油色背景',
    '无场景',
    '手绘笔触',
    '纸张纹理',
    describeImageCanvas(book.size),
  ].join('，')
}

export async function generateCharacterSheet(book, { model = IMAGE_MODEL, signal } = {}) {
  const prompt = buildCharacterSheetPrompt(book)
  const pixels = imagePixelsForSize(book.size)
  const result = await generateAIImage({
    prompt,
    model,
    seed: Math.abs(Number(book.coverArtSeed || 7)) % 2147483647,
    signal,
    size: pixels,
  })
  const image = await compressIllustration(result.dataUrl, {
    width: pixels.width,
    height: pixels.height,
    quality: 0.85,
  })
  return { image, prompt, model, imageUrl: result.imageUrl }
}

export async function generateOneIllustration(book, page, { cover = false, model = IMAGE_MODEL, referenceImage, signal } = {}) {
  const basePrompt = buildPageImagePrompt(book, page, { cover })
  const prompt = referenceImage
    ? `${basePrompt}随附的参考图只用来锁定主角的脸型、发型、服装和配色；请重新设计这一页的动作、场景和构图，不要复制参考图的背景。`
    : basePrompt
  const bubble = !cover && book.textMode === 'bubble'
  const pixels = imagePixelsForSize(book.size)
  const result = await generateAIImage({
    prompt,
    model,
    negativePrompt: bubble ? NEGATIVE_PROMPT_BUBBLE : NEGATIVE_PROMPT,
    referenceImage,
    seed: Math.abs(Number(cover ? book.coverArtSeed || 7 : page.artSeed || 1)) % 2147483647,
    signal,
    size: pixels,
  })
  const image = await compressIllustration(result.dataUrl, {
    width: pixels.width,
    height: pixels.height,
    quality: 0.85,
  })
  return { image, prompt, model, imageUrl: result.imageUrl }
}

export async function generateBookIllustrations(book, { model = IMAGE_MODEL, signal, onlyMissing = false, onProgress, onReference, onCover, onPage } = {}) {
  const pages = book.pages || []
  const needCover = !onlyMissing || !book.coverImage
  const targets = pages
    .map((page, index) => ({ page, index }))
    .filter(({ page }) => !onlyMissing || !page.image)
  const total = targets.length + (needCover ? 1 : 0)
  let done = 0
  const tick = (label) => {
    onProgress?.({ done, total, label })
  }

  let referenceImage = book.artReference || ''
  if (!referenceImage) {
    tick('正在画主角的设定图')
    const sheet = await generateCharacterSheet(book, { model, signal })
    referenceImage = sheet.image
    onReference?.(sheet)
    tick('主角设定图画好了')
  }

  if (needCover) {
    tick('正在画封面')
    const cover = await generateOneIllustration(book, pages[0], { cover: true, model, referenceImage, signal })
    done += 1
    onCover?.(cover)
    tick('封面画好了')
  }

  for (const { page, index } of targets) {
    if (signal?.aborted) throw new Error('已取消 AI 画图')
    tick(`正在画第 ${index + 1} / ${pages.length} 页`)
    const result = await generateOneIllustration(book, page, { model, referenceImage, signal })
    done += 1
    onPage?.(page, result, index)
    tick(`第 ${index + 1} 页画好了`)
  }
  onProgress?.({ done: total, total, label: total ? '这本书画好了' : '所有页面都已经画好' })
  return { model, total, pages: pages.length, done }
}
