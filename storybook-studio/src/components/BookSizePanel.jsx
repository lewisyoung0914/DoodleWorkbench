import { useEffect, useState } from 'react'
import {
  BOOK_SIZE_PRESETS,
  CUSTOM_SIZE_ID,
  SIZE_MAX_MM,
  SIZE_MIN_MM,
  aspectLabel,
  imagePixelsForSize,
  normalizeBookSize,
  sizeLabel,
  validateCustomSize,
} from '../data/sizes.js'
import { Icon } from './Icons.jsx'

export function BookSizePanel({ size, disabled = false, onChange }) {
  const current = normalizeBookSize(size)
  const pixels = imagePixelsForSize(current)
  const [customOpen, setCustomOpen] = useState(current.preset === CUSTOM_SIZE_ID)
  const [draftWidth, setDraftWidth] = useState(String(current.widthMm))
  const [draftHeight, setDraftHeight] = useState(String(current.heightMm))
  const [error, setError] = useState('')

  useEffect(() => {
    setDraftWidth(String(current.widthMm))
    setDraftHeight(String(current.heightMm))
    setCustomOpen(current.preset === CUSTOM_SIZE_ID)
    setError('')
  }, [current.preset, current.widthMm, current.heightMm])

  function choosePreset(preset) {
    if (disabled) return
    setCustomOpen(false)
    setError('')
    onChange({ preset: preset.id, widthMm: preset.widthMm, heightMm: preset.heightMm })
  }

  function applyCustom() {
    if (disabled) return
    const message = validateCustomSize(draftWidth, draftHeight)
    if (message) {
      setError(message)
      return
    }
    setError('')
    onChange({
      preset: CUSTOM_SIZE_ID,
      widthMm: Number(draftWidth),
      heightMm: Number(draftHeight),
    })
  }

  return (
    <section className={`size-panel ${disabled ? 'is-disabled' : ''}`}>
      <div className="size-panel-head">
        <div className="size-panel-title">
          <span className="eyebrow">BOOK SIZE</span>
          <h3><Icon name="book" size={17} /> 成品尺寸</h3>
          <p>尺寸决定插画比例、阅读版式和 PDF 打印页面大小；换比例会需要重画插画。</p>
        </div>
        <div className="size-readout">
          <strong>{sizeLabel(current)}</strong>
          <span>{aspectLabel(current)} · 生成 {pixels.width} × {pixels.height}px</span>
          <span>{pixels.dpi} dpi{pixels.capped ? ' · 受单边 2048px 上限' : ''}</span>
        </div>
      </div>

      <div className="size-presets" role="group" aria-label="成品尺寸预设">
        {BOOK_SIZE_PRESETS.map((preset) => {
          const active = current.preset === preset.id
          return (
            <button
              type="button"
              key={preset.id}
              className={`size-preset ${active ? 'active' : ''}`}
              onClick={() => choosePreset(preset)}
              disabled={disabled}
              aria-pressed={active}
              title={preset.hint}
            >
              <strong>{preset.label}</strong>
              <small>{preset.widthMm} × {preset.heightMm} mm</small>
            </button>
          )
        })}
        <button
          type="button"
          className={`size-preset ${current.preset === CUSTOM_SIZE_ID ? 'active' : ''} ${customOpen ? 'is-open' : ''}`}
          onClick={() => {
            if (disabled) return
            setCustomOpen(true)
          }}
          disabled={disabled}
          aria-pressed={current.preset === CUSTOM_SIZE_ID}
        >
          <strong>自定义</strong>
          <small>自己输入宽 × 高</small>
        </button>
      </div>

      {customOpen ? (
        <div className="size-custom">
          <label className="size-custom-field">
            <span>宽 (mm)</span>
            <input
              type="number"
              value={draftWidth}
              min={SIZE_MIN_MM}
              max={SIZE_MAX_MM}
              step="1"
              inputMode="decimal"
              disabled={disabled}
              onChange={(event) => { setDraftWidth(event.target.value); setError('') }}
              onKeyDown={(event) => { if (event.key === 'Enter') applyCustom() }}
            />
          </label>
          <span className="size-custom-times">×</span>
          <label className="size-custom-field">
            <span>高 (mm)</span>
            <input
              type="number"
              value={draftHeight}
              min={SIZE_MIN_MM}
              max={SIZE_MAX_MM}
              step="1"
              inputMode="decimal"
              disabled={disabled}
              onChange={(event) => { setDraftHeight(event.target.value); setError('') }}
              onKeyDown={(event) => { if (event.key === 'Enter') applyCustom() }}
            />
          </label>
          <button type="button" className="btn primary small" onClick={applyCustom} disabled={disabled}>
            使用这个尺寸
          </button>
          <span className="size-custom-hint">
            宽高 {SIZE_MIN_MM}–{SIZE_MAX_MM} mm，比例在 1:2 到 2:1 之间
          </span>
          {error ? <span className="size-custom-error" role="alert">{error}</span> : null}
        </div>
      ) : null}

      <p className="size-panel-foot">
        <Icon name="leaf" size={12} />
        按 300dpi 计算，单边最高 2048px（Host / 百炼上限）{disabled ? ' · 正在画图时不能改尺寸' : ''}
      </p>
    </section>
  )
}
