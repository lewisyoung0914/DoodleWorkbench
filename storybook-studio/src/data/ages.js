// 年龄档位：真正驱动「文字难度 / 篇幅 / 画风倾向 / 画面复杂度」的一张表。
// UI 上的三句承诺（短句子多重复 / 完整小故事 / 多一点冒险）就落在这里。
export const AGE_PROFILES = {
  '3-5': {
    id: '3-5',
    label: '3–5 岁',
    hint: '短句子，多重复',
    defaultPages: 6,
    maxChars: 18,
    maxSentences: 1,
    repetition: true,
    allowTurn: false,
    narration: '句子短、多用重复句式和拟声词；不用转折词，不出现紧张、离别、独处的画面。',
    artNote: '画面简单、主体大、背景少，避免过多的细节和文字，情绪明亮。',
    styleBias: ['watercolor', 'papercut', 'clay', 'crayon'],
  },
  '5-7': {
    id: '5-7',
    label: '5–7 岁',
    hint: '完整小故事',
    defaultPages: 8,
    maxChars: 30,
    maxSentences: 2,
    repetition: false,
    allowTurn: false,
    narration: '一到两句完整的句子，有清楚的小故事线，结尾安心、满足。',
    artNote: '主体清楚、场景可读，保留少量背景细节。',
    styleBias: ['watercolor', 'gouache', 'pencil', 'collage'],
  },
  '7-10': {
    id: '7-10',
    label: '7–10 岁',
    hint: '多一点冒险',
    defaultPages: 10,
    maxChars: 46,
    maxSentences: 2,
    repetition: false,
    allowTurn: true,
    narration: '可以有一次性转折或小悬念，句子可以长一些，但仍要能配一幅画。',
    artNote: '可以多一点空间纵深和细节，允许明暗对比和氛围。',
    styleBias: ['ink', 'gouache', 'shadow', 'porcelain', 'nianhua'],
  },
}

export function ageProfile(age) {
  return AGE_PROFILES[age] || AGE_PROFILES['5-7']
}

/**
 * 按年龄把一页文字收进篇幅上限：先在句子边界收，再在逗号处收，
 * 保证裁完仍是一句能读通的话。
 */
export function shapePageText(text, profile) {
  let value = String(text || '').trim()
  if (!value) return value
  const hard = profile.maxChars
  const soft = Math.round(hard * 1.15)
  if (profile.maxSentences === 1) {
    const first = value.match(/^[^。！？!?]*[。！？!?](?:[”」』])?/)
    if (first) value = first[0].trim()
  }
  if (value.length <= soft) return value
  const cut = value.slice(0, hard)
  const pause = Math.max(cut.lastIndexOf('，'), cut.lastIndexOf('、'), cut.lastIndexOf('；'), cut.lastIndexOf('：'))
  let body = pause >= 8 ? cut.slice(0, pause) : cut
  // 冒号后面只剩很短一截时（“……小秘密：天一黑”），收在冒号前，别留半句。
  const colon = body.lastIndexOf('：')
  if (colon >= 8 && body.length - colon <= 6) body = body.slice(0, colon)
  body = body.replace(/[，、；：]$/, '')
  return `${body}。`
}
/** 年龄偏置的画风推荐：推荐结果落不进这个年龄段的气质时，换成该段偏好的画风。 */
export function pickAgeStyle(recommended, profile, seed = 0) {
  const bias = profile?.styleBias
  if (!Array.isArray(bias) || bias.length === 0) return recommended
  if (bias.includes(recommended)) return recommended
  return bias[Math.abs(seed) % bias.length]
}
