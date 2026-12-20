import { getStyle } from '../data/styles.js'
import { normalizeBookSize } from '../data/sizes.js'
import {
  AGE_BANDS,
  CHARACTER_PRESETS,
  KIND_EN,
  KIND_LABELS,
  LEARNING_DOMAINS,
  PRIMARY_WORDS,
  SAFETY_RULES,
  SCENES,
  SOUL_OPTIONS,
  WATERMARK_GUARD,
} from '../data/wizard.js'

const STORY_THEME_TO_SOUL = {
  brave: 'courage',
  light: 'family',
  friend: 'friendship',
  lost: 'growth',
  fly: 'discovery',
  journey: 'discovery',
  wonder: 'creativity',
}

const THEME_EMOTION = {
  brave: 'brave',
  light: 'warm',
  friend: 'warm',
  lost: 'reflective',
  fly: 'wonder',
  journey: 'curious',
  wonder: 'wonder',
}

const THEME_NARRATIVE = {
  brave: 'transform',
  light: 'quest',
  friend: 'problem',
  lost: 'journey',
  fly: 'journey',
  journey: 'journey',
  wonder: 'transform',
}

export function getAgeBand(age) {
  const direct = AGE_BANDS.find((band) => band.key === age)
  if (direct) return direct
  if (/^3/.test(age)) return AGE_BANDS[0]
  if (/^9|^1[0-2]/.test(age)) return AGE_BANDS[3]
  if (/^7|^8/.test(age)) return AGE_BANDS[2]
  return AGE_BANDS[1]
}

export function getScene(key) {
  return SCENES.find((scene) => scene.key === key) || SCENES[4]
}

export function getSceneBySetting(setting) {
  return SCENES.find((scene) => scene.setting === setting) || SCENES[0]
}

export function getDomain(key) {
  return LEARNING_DOMAINS.find((domain) => domain.key === key) || LEARNING_DOMAINS[0]
}

export function getOption(group, key) {
  return SOUL_OPTIONS[group]?.find((option) => option.key === key) || SOUL_OPTIONS[group]?.[0]
}

export function sceneKeyForSetting(setting) {
  return getSceneBySetting(setting).key
}

export function inferScene(idea = '', storyTheme = 'wonder') {
  const rules = [
    { key: 'pond', re: /池塘|水塘|睡莲|青蛙/ },
    { key: 'rice-paddy', re: /稻田|稻子|插秧|田埂/ },
    { key: 'stars', re: /星星|银河|月亮|太空|宇宙|夜空/ },
    { key: 'forest', re: /森林|树林|蘑菇|萤火虫|迷路/ },
    { key: 'kitchen', re: /厨房|做饭|烘焙|面团|锅/ },
    { key: 'courtyard', re: /庭院|院子|门廊|晾衣/ },
    { key: 'market', re: /集市|市场|摊位|叫卖/ },
    { key: 'temple', re: /寺庙|庙|香炉|屋檐/ },
    { key: 'festival', re: /节日|过年|中秋|灯笼|团圆/ },
    { key: 'grandma-room', re: /奶奶|外婆|旧照片|针线/ },
    { key: 'kindergarten', re: /幼儿园|小朋友|积木|午睡/ },
    { key: 'meadow', re: /草地|野花|草原|山坡/ },
  ]
  const matched = rules.find((rule) => rule.re.test(idea))
  if (matched) return matched.key
  return {
    light: 'stars',
    brave: 'forest',
    friend: 'courtyard',
    lost: 'forest',
    fly: 'meadow',
    journey: 'meadow',
    wonder: 'courtyard',
  }[storyTheme] || 'meadow'
}

export function inferSoul(idea, storyTheme, age) {
  const emotion = /怕|勇敢|勇气|第一次/.test(idea)
    ? 'brave'
    : /晚安|睡|安静|月亮/.test(idea)
      ? 'calm'
      : THEME_EMOTION[storyTheme] || 'curious'
  const theme = STORY_THEME_TO_SOUL[storyTheme] || 'creativity'
  const narrative = /找|寻|迷路/.test(idea) ? 'quest' : THEME_NARRATIVE[storyTheme] || 'journey'
  const pacing = getAgeBand(age).key === '3-5' ? 'gentle' : /跑|追|热闹|比赛/.test(idea) ? 'lively' : 'varied'
  const color = storyTheme === 'light'
    ? 'dreamy'
    : storyTheme === 'brave'
      ? 'warm-bright'
      : storyTheme === 'journey' || storyTheme === 'fly'
        ? 'fresh'
        : storyTheme === 'wonder'
          ? 'vibrant'
          : 'warm-bright'
  return { emotion, theme, narrative, pacing, color }
}

export function mergeSoul(base, override = {}) {
  return {
    emotion: override.emotion || base.emotion || 'curious',
    theme: override.theme || base.theme || 'creativity',
    narrative: override.narrative || base.narrative || 'journey',
    pacing: override.pacing || base.pacing || 'varied',
    color: override.color || base.color || 'fresh',
  }
}

export function soulStoryTheme(soul) {
  return getOption('theme', soul?.theme)?.storyTheme || 'wonder'
}

export function defaultCharacter({ idea = '', heroKind = 'child', heroName = '', companionKind = 'cat', companionName = '', styleId = 'watercolor' } = {}) {
  const preset = CHARACTER_PRESETS[heroKind] || CHARACTER_PRESETS.child
  const style = getStyle(styleId)
  return {
    name: heroName || KIND_LABELS[heroKind] || '小主角',
    enName: KIND_EN[heroKind] || 'a little child',
    kind: heroKind,
    age: null,
    signature: preset.signature,
    outfit: preset.outfit,
    color: preset.color || style.hero,
    companionName: companionName || '小伙伴',
    companionKind,
    companionColor: getStyle(styleId).companion,
    lock: 'strict',
  }
}

export function normalizeCharacter(book, inferred = {}) {
  const style = getStyle(book.styleId)
  const pages = book.pages || []
  const heroKind = book.character?.kind || pages[0]?.scene?.heroKind || inferred.heroKind || 'child'
  const companionKind = book.character?.companionKind || pages[0]?.scene?.companionKind || inferred.companionKind || 'cat'
  const preset = CHARACTER_PRESETS[heroKind] || CHARACTER_PRESETS.child
  const base = defaultCharacter({
    heroKind,
    heroName: book.character?.name || book.heroName || inferred.heroName,
    companionKind,
    companionName: book.character?.companionName || inferred.companionName,
    styleId: book.styleId,
  })
  return {
    ...base,
    ...book.character,
    kind: heroKind,
    companionKind,
    color: book.character?.color || preset.color || style.hero,
    companionColor: book.character?.companionColor || style.companion,
    signature: book.character?.signature || preset.signature,
    outfit: book.character?.outfit || preset.outfit,
    lock: 'strict',
  }
}

export function buildLearningNote(page, age, domainKey, index = 0) {
  const band = getAgeBand(age)
  const domain = getDomain(domainKey)
  const text = String(page?.text || '')
  const found = PRIMARY_WORDS.find((item) => text.includes(item.word)) || PRIMARY_WORDS[(index + 1) % PRIMARY_WORDS.length]
  const word = found.word
  const pinyin = found.pinyin
  let question

  if (band.key === '3-5') {
    question = domain.key === 'math'
      ? `数一数，这一页里有几个“${word}”？`
      : `找一找，“${word}”藏在这一页的哪里？`
  } else {
    const questions = {
      language: `读一读“${word}”，再在这一页里找一个和它连在一起的词。`,
      cognition: `这一页有哪些颜色和形状？指一指“${word}”在哪里。`,
      science: `为什么会出现“${word}”？它在这一页里发生了什么变化？`,
      math: `数一数，这一页里有几处“${word}”？比一比谁多谁少。`,
      history: `很久以前，人们也会这样和“${word}”相处吗？`,
      psychology: `这一页里，“${word}”让主角心里有什么感觉？`,
      social: `如果你是主角，你会怎么把“${word}”这件事说给朋友听？`,
      nature: `在真实世界里，“${word}”是什么样子的？`,
      creativity: `如果给这一页再加一样和“${word}”有关的东西，你会画什么？`,
    }
    question = questions[domain.key] || questions.language
  }

  return { word, pinyin, question, domain: domain.key }
}

export function scanContentSafety(text) {
  const source = String(text || '')
  const reasons = SAFETY_RULES.filter((rule) => rule.re.test(source)).map((rule) => rule.reason)
  return {
    safe: reasons.length === 0,
    reasons,
    message: reasons.length ? `这个故事里有不适合幼儿的内容：${reasons.join('、')}。请换一种说法。` : '',
  }
}

export function normalizeBook(book) {
  const idea = book.idea || ''
  const storyTheme = book.theme || 'wonder'
  const age = book.age || '5-7'
  const band = getAgeBand(age)
  const oldWizard = book.wizard || {}
  const soul = mergeSoul(inferSoul(idea, storyTheme, age), oldWizard.soul)
  const sceneKey = oldWizard.sceneKey || inferScene(idea, storyTheme)
  const learningDomain = oldWizard.learningDomain || band.domains[0] || 'language'
  const character = normalizeCharacter(book, {
    heroKind: book.pages?.[0]?.scene?.heroKind,
    companionKind: book.pages?.[0]?.scene?.companionKind,
    heroName: book.heroName,
  })
  const pages = (book.pages || []).map((page, index) => ({
    ...page,
    textEn: page.textEn || '',
    learning: page.learning || buildLearningNote(page, age, learningDomain, index),
  }))
  const safety = scanContentSafety([idea, ...pages.map((page) => page.text)].join(' '))
  const bilingual = oldWizard.bilingual ?? pages.some((page) => page.textEn)
  return {
    ...book,
    age,
    size: normalizeBookSize(book.size),
    textMode: book.textMode === 'bubble' ? 'bubble' : 'caption',
    heroName: book.heroName || character.name,
    character,
    wizard: {
      ageBand: band.key,
      sceneKey,
      learningDomain,
      bilingual,
      cclp: 'strict',
      ...oldWizard,
      soul,
      safety,
    },
    pages,
  }
}

export function buildCharacterAnchor(book) {
  const c = book.character || {}
  return [
    `主角：${c.name || '小主角'}（${KIND_EN[c.kind] || 'a little child'}，${KIND_LABELS[c.kind] || '小孩'}）`,
    `MUST keep identical: ${c.signature || '固定的标志特征'}；${c.outfit || '固定的服装'}；主色 ${c.color || '暖色'}。`,
    `伙伴：${c.companionName || '小伙伴'}（${KIND_EN[c.companionKind] || 'a little animal'}），标志色 ${c.companionColor || '暖黄色'}。`,
    'CCLP STRICT: 每一页的脸型、发型、体型、服装与配色必须完全一致，只允许表情、姿势和场景光线变化；禁止重新设计角色。',
  ].join(' ')
}

export function buildImagePrompt(book, page) {
  const style = getStyle(book.styleId)
  const scene = getScene(book.wizard?.sceneKey)
  const soul = book.wizard?.soul || {}
  const emotion = getOption('emotion', soul.emotion)
  const color = getOption('color', soul.color)
  const index = book.pages?.findIndex((item) => item.id === page.id) || 0
  const composition = [
    '中景，主角在画面偏左，右侧留出故事空间',
    '稍微俯视，主角在画面右侧，前景有引导线',
    '近景，主角占据画面三分之一，背景留出呼吸感',
    '低机位，主角在画面中央，天空或树冠形成包围',
  ][index % 4]
  const observables = scene.observables?.join('、') || '草地、野花、低低的云'
  return [
    `【风格 STYLE】${style.name} / ${style.en}。${style.description}`,
    `【角色锁定 CHARACTER LOCK · CCLP ${book.wizard?.cclp === 'strict' ? 'STRICT' : 'FLEX'}】${buildCharacterAnchor(book)}`,
    `【场景 SCENE】${scene.label}（${scene.en}）：${observables}。${page.scene?.description || ''}`,
    `【情绪 MOOD】${emotion.label}（${emotion.en}）；色彩气质：${color.label}。`,
    `【构图 COMPOSITION】${composition}；儿童绘本跨页插画，角色与场景比例适合 ${book.age} 岁读者。`,
    '【渲染 RENDER】统一纸张纹理与笔触，柔和自然光，边缘干净，避免照片写实，避免 3D 塑料感，画面里不要出现文字。',
    `【水印防护 WATERMARK GUARD】${WATERMARK_GUARD}`,
  ].join('\n')
}

export function buildQualityChecks(book) {
  const band = getAgeBand(book.age)
  const pages = book.pages || []
  const character = book.character || {}
  const wizard = book.wizard || {}
  const prompt = pages[0] ? buildImagePrompt(book, pages[0]) : ''
  const avgChars = pages.length ? Math.round(pages.reduce((sum, page) => sum + page.text.length, 0) / pages.length) : 0
  const safe = wizard.safety?.safe ?? scanContentSafety([book.idea, ...pages.map((page) => page.text)].join(' ')).safe
  const bilingualOk = !wizard.bilingual || pages.every((page) => page.textEn?.trim())
  const items = [
    {
      id: 'safety',
      label: '内容安全',
      status: safe ? 'pass' : 'fail',
      detail: safe ? '未发现暴力、恐怖、成人或商业推广内容' : wizard.safety?.reasons?.join('、') || '需要调整',
    },
    {
      id: 'age',
      label: '适龄语言',
      status: avgChars <= band.maxChars ? 'pass' : 'warn',
      detail: `平均 ${avgChars} 字 / 建议 ≤ ${band.maxChars} 字 · ${band.note}`,
    },
    {
      id: 'character',
      label: '角色一致性',
      status: character.name && character.signature && character.outfit ? 'pass' : 'warn',
      detail: character.name ? `${character.name}：${character.signature}` : '还没有填写角色锚点',
    },
    {
      id: 'scene',
      label: '场景锁定',
      status: wizard.sceneKey ? 'pass' : 'warn',
      detail: wizard.sceneKey ? `${getScene(wizard.sceneKey).label} · ${getScene(wizard.sceneKey).hint}` : '还没有选择核心场景',
    },
    {
      id: 'learning',
      label: '学习点',
      status: pages.every((page) => page.learning?.word && page.learning?.question) ? 'pass' : 'warn',
      detail: `${pages.filter((page) => page.learning?.question).length}/${pages.length} 页有共读问题`,
    },
    {
      id: 'prompt',
      label: '提示词完整',
      status: prompt.includes('MUST keep identical') && prompt.includes('no watermark') ? 'pass' : 'warn',
      detail: '包含角色锁定、场景、风格、渲染与水印防护',
    },
    {
      id: 'bilingual',
      label: '双语完整',
      status: bilingualOk ? 'pass' : 'warn',
      detail: wizard.bilingual ? `${pages.filter((page) => page.textEn?.trim()).length}/${pages.length} 页有英文` : '未开启双语，可跳过',
    },
    {
      id: 'consistency',
      label: '跨页一致',
      status: new Set(pages.map((page) => page.scene?.heroKind)).size <= 1 ? 'pass' : 'warn',
      detail: '主角形象与服装由角色卡锁定',
    },
  ]
  const passed = items.filter((item) => item.status === 'pass').length
  return {
    items,
    passed,
    total: items.length,
    score: Math.round((passed / items.length) * 100),
    level: passed === items.length ? 'ready' : passed >= items.length - 2 ? 'almost' : 'needs-work',
  }
}

export function buildCreatorNotes(book) {
  const style = getStyle(book.styleId)
  const scene = getScene(book.wizard?.sceneKey)
  const soul = book.wizard?.soul || {}
  const quality = buildQualityChecks(book)
  const lines = [
    `# ${book.title}`,
    '',
    `> ${book.subtitle || ''}`,
    '',
    `- 小作者：${book.author || '未填写'}`,
    `- 适读年龄：${book.age}`,
    `- 主题：${book.themeLabel || book.theme}`,
    `- 核心场景：${scene.label}（${scene.en}）`,
    `- 画风：${style.name}（${style.en}）`,
    `- 故事灵魂：${getOption('emotion', soul.emotion)?.label} / ${getOption('theme', soul.theme)?.label} / ${getOption('narrative', soul.narrative)?.label} / ${getOption('pacing', soul.pacing)?.label} / ${getOption('color', soul.color)?.label}`,
    `- 学习领域：${getDomain(book.wizard?.learningDomain).label}`,
    `- 质检：${quality.passed}/${quality.total}（${quality.score} 分）`,
    '',
    '## 角色卡 · CCLP STRICT',
    '',
    `- 主角：${book.character?.name || '小主角'}（${KIND_LABELS[book.character?.kind] || '小孩'}）`,
    `- 标志特征：${book.character?.signature || ''}`,
    `- 固定服装：${book.character?.outfit || ''}`,
    `- 主色：${book.character?.color || ''}`,
    `- 伙伴：${book.character?.companionName || ''}`,
    '',
    '## 分镜与画面提示词',
    '',
  ]
  book.pages.forEach((page, index) => {
    lines.push(
      `### 第 ${index + 1} 页`,
      '',
      page.text,
      '',
      page.textEn ? `**English**：${page.textEn}` : '',
      page.textEn ? '' : '',
      `**学习点**：${page.learning?.word || ''}（${page.learning?.pinyin || ''}）· ${page.learning?.question || ''}`,
      '',
      '**画面提示词**：',
      '',
      '```text',
      buildImagePrompt(book, page),
      '```',
      '',
    )
  })
  lines.push('## 质检清单', '')
  quality.items.forEach((item) => {
    lines.push(`- [${item.status === 'pass' ? 'x' : ' '}] ${item.label}：${item.detail}`)
  })
  lines.push('', '---', '', '由小芽绘本工坊 · 绘本魔法师工作流生成')
  return lines.join('\n')
}

export function ageOptions() {
  return AGE_BANDS.map((band) => ({ value: band.key, label: band.label, hint: band.note }))
}
