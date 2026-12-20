// 成品尺寸：单位 mm。宽高同时决定插画比例、阅读版式和 PDF 页面大小。
export const BOOK_SIZE_PRESETS = [
  { id: 'book-4x5', label: '绘本 4:5', hint: '默认小开本', widthMm: 148, heightMm: 185 },
  { id: 'a5', label: 'A5 竖版', hint: '竖版', widthMm: 148, heightMm: 210 },
  { id: 'b5', label: 'B5 竖版', hint: '竖版', widthMm: 176, heightMm: 250 },
  { id: 'a4', label: 'A4 竖版', hint: '竖版', widthMm: 210, heightMm: 297 },
  { id: 'square', label: '方形', hint: '正方形', widthMm: 210, heightMm: 210 },
  { id: 'a4-landscape', label: 'A4 横版', hint: '横向', widthMm: 297, heightMm: 210 },
]

export const CUSTOM_SIZE_ID = 'custom'
export const DEFAULT_BOOK_SIZE = { preset: 'book-4x5', widthMm: 148, heightMm: 185 }

// 自定义尺寸的保护范围，避免输入过小无法排版或比例过于极端。
export const SIZE_MIN_MM = 80
export const SIZE_MAX_MM = 420
export const SIZE_MIN_RATIO = 0.5
export const SIZE_MAX_RATIO = 2
// 生成时按 300dpi 计算，但单边不能超过 Host / 百炼的 2048px 上限。
export const PRINT_DPI = 300
export const MAX_IMAGE_SIDE = 2048
export const MIN_IMAGE_SIDE = 512

const IMAGE_STEP = 16

function roundMm(value) {
  return Math.round(Number(value) * 10) / 10
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function validateCustomSize(widthMm, heightMm) {
  const width = Number(widthMm)
  const height = Number(heightMm)
  if (!Number.isFinite(width) || !Number.isFinite(height)) return '请输入宽和高'
  if (width < SIZE_MIN_MM || width > SIZE_MAX_MM || height < SIZE_MIN_MM || height > SIZE_MAX_MM) {
    return `宽高需在 ${SIZE_MIN_MM}–${SIZE_MAX_MM} mm 之间`
  }
  const ratio = width / height
  if (ratio < SIZE_MIN_RATIO || ratio > SIZE_MAX_RATIO) return '宽高比需在 1:2 到 2:1 之间'
  return ''
}

export function isValidCustomSize(widthMm, heightMm) {
  return validateCustomSize(widthMm, heightMm) === ''
}

export function normalizeBookSize(size) {
  const candidate = size && typeof size === 'object' ? size : {}
  if (candidate.preset && candidate.preset !== CUSTOM_SIZE_ID) {
    const preset = BOOK_SIZE_PRESETS.find((item) => item.id === candidate.preset)
    if (preset) return { preset: preset.id, widthMm: preset.widthMm, heightMm: preset.heightMm }
  }
  if (isValidCustomSize(candidate.widthMm, candidate.heightMm)) {
    return {
      preset: CUSTOM_SIZE_ID,
      widthMm: roundMm(candidate.widthMm),
      heightMm: roundMm(candidate.heightMm),
    }
  }
  return { ...DEFAULT_BOOK_SIZE }
}

export function sizeKey(size) {
  const normalized = normalizeBookSize(size)
  return `${normalized.widthMm}x${normalized.heightMm}`
}

export function aspectRatio(size) {
  const normalized = normalizeBookSize(size)
  return normalized.widthMm / normalized.heightMm
}

export function sameAspect(a, b) {
  // ISO A/B 系列（A4 / A5 / B5）用整数毫米标注后比例有约 0.003 的舍入差，按同一比例处理。
  return Math.abs(aspectRatio(a) - aspectRatio(b)) < 0.006
}

export function sizeLabel(size) {
  const normalized = normalizeBookSize(size)
  return `${normalized.widthMm} × ${normalized.heightMm} mm`
}

export function aspectLabel(size) {
  const normalized = normalizeBookSize(size)
  const ratio = normalized.widthMm / normalized.heightMm
  const known = [
    [4, 5, '4:5'],
    [3, 4, '3:4'],
    [2, 3, '2:3'],
    [1, 1, '1:1'],
    [4, 3, '4:3'],
    [3, 2, '3:2'],
    [16, 9, '16:9'],
    [1, 2, '1:2'],
  ].find(([width, height]) => Math.abs(width / height - ratio) < 0.005)
  if (known) return known[2]
  if (ratio < 1) return `1:${(1 / ratio).toFixed(2)}`
  return `${ratio.toFixed(2)}:1`
}

export function describeImageCanvas(size) {
  const normalized = normalizeBookSize(size)
  const ratio = normalized.widthMm / normalized.heightMm
  if (ratio === 1) return '方形一比一'
  const known = [
    { width: 4, height: 5, label: '竖版四比五' },
    { width: 3, height: 4, label: '竖版三比四' },
    { width: 2, height: 3, label: '竖版二比三' },
    { width: 4, height: 3, label: '横版四比三' },
    { width: 3, height: 2, label: '横版三比二' },
    { width: 16, height: 9, label: '横版十六比九' },
  ].find((item) => Math.abs(item.width / item.height - ratio) < 0.005)
  if (known) return known.label
  if (ratio < 1) return `竖版，画面宽高比约 1:${(1 / ratio).toFixed(2)}`
  return `横版，画面宽高比约 ${ratio.toFixed(2)}:1`
}

function roundToStep(value) {
  return Math.round(value / IMAGE_STEP) * IMAGE_STEP
}

/**
 * 按成品尺寸计算发给模型的像素尺寸。
 * 目标 300dpi；超过单边上限时等比缩小，并取 16 的倍数。
 */
export function imagePixelsForSize(size, {
  dpi = PRINT_DPI,
  maxSide = MAX_IMAGE_SIDE,
  minSide = MIN_IMAGE_SIDE,
} = {}) {
  const normalized = normalizeBookSize(size)
  const rawWidth = (normalized.widthMm / 25.4) * dpi
  const rawHeight = (normalized.heightMm / 25.4) * dpi
  const scale = Math.min(1, maxSide / Math.max(rawWidth, rawHeight))
  const width = clamp(roundToStep(rawWidth * scale), minSide, maxSide)
  const height = clamp(roundToStep(rawHeight * scale), minSide, maxSide)
  const effectiveDpi = Math.min(
    width / (normalized.widthMm / 25.4),
    height / (normalized.heightMm / 25.4),
  )
  return {
    width,
    height,
    dpi: Math.min(dpi, Math.round(effectiveDpi)),
    targetDpi: dpi,
    capped: scale < 1,
  }
}

export function bookSizeStyle(size) {
  const normalized = normalizeBookSize(size)
  return { aspectRatio: `${normalized.widthMm} / ${normalized.heightMm}` }
}

export function bookAspectVars(size) {
  const normalized = normalizeBookSize(size)
  const ratio = normalized.widthMm / normalized.heightMm
  return {
    '--book-aspect': `${normalized.widthMm} / ${normalized.heightMm}`,
    '--book-spread-aspect': `${normalized.widthMm * 2} / ${normalized.heightMm}`,
    '--book-ratio': String(ratio),
    '--book-spread-ratio': String(ratio * 2),
  }
}
