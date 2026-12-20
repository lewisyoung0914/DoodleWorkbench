import { useState } from 'react'
import { getStyle } from '../data/styles.js'
import { normalizeBookSize } from '../data/sizes.js'
import { Icon } from './Icons.jsx'

function ArtPlaceholder({ cover = false, compact = false }) {
  return (
    <div className={`ai-art-placeholder ${cover ? 'is-cover' : ''} ${compact ? 'is-compact' : ''}`}>
      <span className="ai-art-spark" aria-hidden="true">✦</span>
      <strong>{cover ? 'AI 封面待绘制' : 'AI 插画待生成'}</strong>
      {compact ? null : <small>点上方“开始画整本书”</small>}
    </div>
  )
}

export function CoverVisual({ book, compact = false, showHint = false }) {
  const style = getStyle(book.styleId)
  const titleClass = book.title?.length > 10 ? 'is-long' : book.title?.length > 6 ? 'is-medium' : ''
  return (
    <div
      className={`cover-visual style-${book.styleId} ${compact ? 'is-compact' : ''}`}
      style={{ '--cover-paper': style.paper, '--cover-ink': style.ink, '--cover-accent': style.accent }}
    >
      <div className="cover-visual-art">
        {book.coverImage ? (
          <img
            className="cover-visual-image"
            src={book.coverImage}
            alt={`${book.title}封面`}
            draggable="false"
          />
        ) : (
          <ArtPlaceholder cover compact={compact} />
        )}
      </div>
      <div className="cover-visual-wash" />
      <span className="cover-visual-spine" aria-hidden="true" />
      <div className="cover-visual-type">
        <span className="cover-kicker">小芽原创绘本</span>
        <h3 className={titleClass}>{book.title}</h3>
        {!compact && book.subtitle ? <p>{book.subtitle}</p> : null}
        <span className="cover-rule" aria-hidden="true" />
      </div>
      <div className="cover-visual-credit">
        <span>{book.author ? `文 / ${book.author}` : '文 / 小芽绘本工坊'}</span>
        <span>{style.name}</span>
      </div>
      {showHint && book.coverImage ? (
        <span className="cover-open-hint">
          <Icon name="book" size={15} /> 翻开
        </span>
      ) : null}
    </div>
  )
}

export function PageVisual({ book, page, index, total, language = 'zh', generating = false }) {
  const style = getStyle(book.styleId)
  const hasEnglish = Boolean(page.textEn?.trim())
  const showEnglish = hasEnglish && language !== 'zh'
  const showChinese = language !== 'en' || !hasEnglish
  const longText = [showChinese ? page.text : '', showEnglish ? page.textEn : ''].join(' ').length > 76
  const bookSize = normalizeBookSize(book.size)
  return (
    <div
      className={`page-visual style-${book.styleId} ${longText ? 'long-text' : ''} ${showEnglish ? 'has-english' : ''} ${showEnglish && !showChinese ? 'english-only' : ''}`}
      style={{
        '--page-paper': style.paper,
        '--page-ink': style.ink,
        '--page-accent': style.accent,
        '--page-aspect': `${bookSize.widthMm} / ${bookSize.heightMm}`,
      }}
    >
      <div className="page-visual-art">
        {page.image ? (
          <img
            className="page-visual-image"
            src={page.image}
            alt={page.text}
            loading={index > 1 ? 'lazy' : 'eager'}
            draggable="false"
          />
        ) : (
          <ArtPlaceholder compact={false} />
        )}
        {generating ? (
          <div className="page-art-generating">
            <span className="mini-spinner" />
            AI 正在画这一页
          </div>
        ) : null}
      </div>
      <div className="page-visual-copy">
        {showChinese && !(book.textMode === 'bubble' && page.image) ? <p className="page-text-zh">{page.text}</p> : null}
        {showEnglish ? <p className="page-text-en" lang="en">{page.textEn}</p> : null}
        <span className="page-folio">{index + 1}</span>
      </div>
    </div>
  )
}

// 画风卡只显示真实 AI 生成的示意图（随插件内置，宿主在 /sprout-storybook/asset/styles/<id> 提供）。
// 程序化 SVG 不再参与画风页。
export function StylePreview({ styleId, className = '' }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`style-preview ${className}`} aria-hidden="true">
      {failed ? (
        <div className="style-preview-missing">示意图缺失</div>
      ) : (
        <img
          className="style-preview-art"
          src={`/sprout-storybook/asset/styles/${styleId}`}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}
