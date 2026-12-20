import { useEffect, useMemo, useRef, useState } from 'react'
import { STYLES, getStyle, recommendStyle } from '../data/styles.js'
import { ageProfile, pickAgeStyle } from '../data/ages.js'
import {
  bookSizeStyle,
  imagePixelsForSize,
  normalizeBookSize,
  sameAspect,
  sizeLabel,
} from '../data/sizes.js'
import { hashString } from '../lib/storyEngine.js'
import { reinterpretScene } from '../lib/storyEngine.js'
import { formatDate } from '../lib/format.js'
import {
  IMAGE_MODEL,
  fetchImageCapability,
  generateBookIllustrations,
  generateOneIllustration,
} from '../lib/imageEngine.js'
import { CoverVisual, PageVisual, StylePreview } from './BookVisuals.jsx'
import { BookSizePanel } from './BookSizePanel.jsx'
import { ConfirmDialog, Modal } from './Modal.jsx'
import { Icon } from './Icons.jsx'

const STEPS = [
  { n: 1, label: '灵感', desc: '一句话的种子', icon: 'sparkles' },
  { n: 2, label: '故事', desc: '按年龄定页数', icon: 'book' },
  { n: 3, label: '画风', desc: '给故事挑件衣服', icon: 'image' },
  { n: 4, label: '分镜', desc: '一页一页排好', icon: 'edit' },
  { n: 5, label: '成书', desc: '翻开第一页', icon: 'heart' },
]

const RAIL_TIPS = {
  1: '不用想得很完整。一个角色、一个麻烦、一件小东西，就够故事发芽了。',
  2: '读一遍，把不像孩子会说的话改掉。孩子原话里的笨拙和可爱，最值得保留。',
  3: '没有标准答案。让孩子指一指：哪一张让他想伸手摸一摸？',
  4: '试试把最安静的一页和最强的一页放在一起，故事会有呼吸。',
  5: '先读一遍，再决定要不要上架。书是给孩子看的，不是给完成度看的。',
}

const SETTINGS = [
  { key: 'home', label: '小屋' },
  { key: 'garden', label: '花园' },
  { key: 'forest', label: '森林' },
  { key: 'sky', label: '云上' },
  { key: 'space', label: '太空' },
  { key: 'ocean', label: '海边' },
  { key: 'mountain', label: '山谷' },
  { key: 'city', label: '城市' },
]

const TIMES = [
  { key: 'day', label: '白天' },
  { key: 'dusk', label: '黄昏' },
  { key: 'night', label: '夜晚' },
]

function StepFooter({ children, onPrev, prevLabel = '上一步', next, nextLabel, onNext, disabled }) {
  return (
    <div className="step-footer">
      <div>{onPrev ? <button type="button" className="btn ghost" onClick={onPrev}><Icon name="arrowLeft" size={15} /> {prevLabel}</button> : null}</div>
      <div className="step-footer-right">
        {children}
        {onNext ? (
          <button type="button" className="btn primary" onClick={onNext} disabled={disabled}>
            {nextLabel} <Icon name="arrowRight" size={16} />
          </button>
        ) : next}
      </div>
    </div>
  )
}

function IdeaStep({ book, onUpdate, onRegenerate }) {
  const style = getStyle(book.styleId)
  return (
    <div className="step-panel">
      <div className="step-heading">
        <span className="eyebrow">STEP 01 · THE SEED</span>
        <h2>故事是从哪句话长出来的？</h2>
        <p>可以改一改，也可以换一颗种子。小芽会用新的灵感重新长出一个故事。</p>
      </div>

      <div className="idea-editor paper-card">
        <label className="big-textarea-label">
          <span><Icon name="sparkles" size={16} /> 那颗种子</span>
          <textarea
            value={book.idea}
            onChange={(event) => onUpdate({ idea: event.target.value })}
            rows={4}
            maxLength={200}
          />
        </label>
        <div className="idea-meta-row">
          <label className="field compact">
            <span>小作者</span>
            <input
              value={book.author || ''}
              onChange={(event) => onUpdate({ author: event.target.value })}
              placeholder="可不填"
              maxLength={12}
            />
          </label>
          <label className="field compact">
            <span>适合年龄</span>
            <select value={book.age} onChange={(event) => onUpdate({ age: event.target.value })}>
              <option value="3-5">3–5 岁</option>
              <option value="5-7">5–7 岁</option>
              <option value="7-10">7–10 岁</option>
            </select>
            <small className="field-hint">
              按 {ageProfile(book.age).label} 写 · 每页 ≤{ageProfile(book.age).maxChars} 字 · {ageProfile(book.age).hint}
            </small>
          </label>
          <label className="field compact">
            <span>文字位置</span>
            <select
              value={book.textMode === 'bubble' ? 'bubble' : 'caption'}
              onChange={(event) => onUpdate({ textMode: event.target.value })}
            >
              <option value="caption">画面下方</option>
              <option value="bubble">画进气泡</option>
            </select>
            <small className="field-hint">
              {book.textMode === 'bubble'
                ? '每页一句对白画进画面，改完要重画该页才生效'
                : '叙述文字排在画面下方'}
            </small>
          </label>
          <div className="seed-facts">
            <span><strong>{book.pages.length}</strong> 页</span>
            <span><strong>{book.themeLabel}</strong> 故事</span>
            <span><strong>{style.name}</strong> 画风</span>
          </div>
        </div>
      </div>

      <div className="seed-next">
        <div>
          <h3>想换一个故事走向？</h3>
          <p>会重新生成 {book.pages.length} 页文字和画面建议，已经改过的文字会被替换。</p>
        </div>
        <button type="button" className="btn secondary" onClick={onRegenerate}>
          <Icon name="refresh" size={16} /> 用这颗种子重新发芽
        </button>
      </div>
    </div>
  )
}

function StoryStep({ book, onUpdate, onNext, onPrev, onRegenerate }) {
  const totalChars = book.pages.reduce((sum, page) => sum + page.text.length, 0)
  function updatePage(pageId, text) {
    onUpdate({
      pages: book.pages.map((page) => (page.id === pageId ? { ...page, text } : page)),
    })
  }
  return (
    <div className="step-panel">
      <div className="step-heading row-heading">
        <div>
          <span className="eyebrow">STEP 02 · THE STORY</span>
          <h2>故事长出了 {book.pages.length} 片叶子</h2>
          <p>大声读一遍。哪一句拗口，就把它改成孩子会说的话。</p>
        </div>
        <div className="story-stats">
          <span><strong>{totalChars}</strong> 字</span>
          <span><strong>{Math.max(2, Math.round(totalChars / 180))}</strong> 分钟</span>
        </div>
      </div>

      <div className="story-title-card paper-card">
        <label className="field title-field">
          <span>书名</span>
          <input value={book.title} onChange={(event) => onUpdate({ title: event.target.value })} maxLength={24} />
        </label>
        <label className="field">
          <span>一句话简介</span>
          <input value={book.subtitle || ''} onChange={(event) => onUpdate({ subtitle: event.target.value })} maxLength={60} />
        </label>
      </div>

      <div className="story-pages">
        {book.pages.map((page, index) => (
          <article className="story-page-row" key={page.id}>
            <div className="story-page-number">
              <span>{String(index + 1).padStart(2, '0')}</span>
              <i />
            </div>
            <textarea
              value={page.text}
              onChange={(event) => updatePage(page.id, event.target.value)}
              rows={page.text.length > 60 ? 3 : 2}
              maxLength={240}
              aria-label={`第 ${index + 1} 页文字`}
            />
            <span className="story-page-count">{page.text.length}/240</span>
          </article>
        ))}
      </div>

      <StepFooter onPrev={onPrev}>
        <button type="button" className="btn ghost" onClick={onRegenerate}>
          <Icon name="refresh" size={15} /> 整本重写
        </button>
        <button type="button" className="btn primary" onClick={onNext}>
          去挑画风 <Icon name="arrowRight" size={16} />
        </button>
      </StepFooter>
    </div>
  )
}

function StyleStep({ book, onUpdate, onNext, onPrev }) {
  const recommended = pickAgeStyle(
    recommendStyle(book.theme, book.pages[0]?.scene?.time),
    ageProfile(book.age),
    hashString(`${book.id}-style`),
  )
  const selected = getStyle(book.styleId)
  return (
    <div className="step-panel">
      <div className="step-heading">
        <span className="eyebrow">STEP 03 · THE LOOK</span>
        <h2>给故事挑一件衣服</h2>
        <p>不是选“最好看”的，是选最像这个故事呼吸方式的。小芽根据故事气质给出了一个建议。</p>
      </div>

      <div className="recommend-banner">
        <span className="recommend-icon"><Icon name="wand" size={20} /></span>
        <div>
          <strong>小芽觉得「{getStyle(recommended).name}」和这个故事很合拍</strong>
          <span>{getStyle(recommended).tagline}</span>
        </div>
        {book.styleId !== recommended ? (
          <button type="button" className="text-button" onClick={() => onUpdate({ styleId: recommended })}>
            试试推荐 <Icon name="arrowRight" size={14} />
          </button>
        ) : (
          <span className="recommend-current"><Icon name="check" size={14} /> 正在使用</span>
        )}
      </div>

      <div className="style-layout">
        <div className="style-grid">
          {STYLES.map((style) => (
            <button
              type="button"
              key={style.id}
              className={`style-card ${book.styleId === style.id ? 'selected' : ''}`}
              onClick={() => onUpdate({ styleId: style.id })}
              aria-pressed={book.styleId === style.id}
            >
              <div className="style-card-art"><StylePreview styleId={style.id} /></div>
              <div className="style-card-body">
                <div className="style-card-title">
                  <strong>{style.name}</strong>
                  {style.id === recommended ? <span className="tiny-badge">推荐</span> : null}
                </div>
                <span className="style-card-tagline">{style.tagline}</span>
                <div className="swatch-row">
                  {style.swatches.map((color) => <i key={color} style={{ background: color }} />)}
                </div>
              </div>
              {book.styleId === style.id ? <span className="style-selected-mark"><Icon name="check" size={14} /></span> : null}
            </button>
          ))}
        </div>

        <aside className="style-detail paper-card">
          <div className="style-detail-preview"><StylePreview styleId={book.styleId} /></div>
          <span className="eyebrow">YOUR PICK</span>
          <h3>{selected.name}</h3>
          <p>{selected.description}</p>
          <div className="style-detail-meta">
            <div><span>适合</span><strong>{selected.tagline.split('，')[0]}</strong></div>
            <div><span>全书用色</span><div className="swatch-row large">{selected.swatches.map((color) => <i key={color} style={{ background: color }} />)}</div></div>
          </div>
          <p className="style-detail-note"><Icon name="leaf" size={14} /> 整本书的角色、光线和纸张质感会保持一致。</p>
        </aside>
      </div>

      <StepFooter onPrev={onPrev} onNext={onNext} nextLabel="下一步：编排分镜" />
    </div>
  )
}

function ArtPanel({
  book,
  done,
  total,
  busy,
  progress,
  error,
  capability,
  model,
  onModel,
  onGenerate,
  onCancel,
  onOpenSettings,
  onRedrawCover,
}) {
  const missing = Math.max(0, total - done)
  const ready = capability?.ready === true
  const pixels = imagePixelsForSize(book.size)
  return (
    <section className={`art-panel ${busy ? 'is-busy' : ''}`}>
      <div className="art-panel-copy">
        <span className="eyebrow">AI ILLUSTRATION</span>
        <h3>让 AI 把这本书画出来</h3>
        <p>
          封面 + {book.pages.length} 页，共 {total} 张成品图；另用 1 张角色设定图锁定主角，每页按场景和画风单独绘制。
          成品 {sizeLabel(book.size)} · 生成 {pixels.width} × {pixels.height}px（{pixels.dpi} dpi）。
        </p>
        <div className="art-panel-meta">
          <span className={`art-status ${done === total ? 'is-ready' : ''}`}>
            {done === total ? <><Icon name="check" size={13} /> 全部画好</> : `已画 ${done} / ${total}`}
          </span>
          <span className="art-model-note">{model === 'wan2.7-image' ? 'Wan 2.7 Image · 线稿感' : 'Qwen-Image 3.0 Pro · 绘画感'}</span>
        </div>
      </div>
      <div className="art-panel-actions">
        <label className="field art-model-field">
          <span>画图模型</span>
          <select value={model} onChange={(event) => onModel(event.target.value)} disabled={busy}>
            <option value="qwen-image-3.0-pro">Qwen-Image 3.0 Pro · 绘画感</option>
            <option value="wan2.7-image">Wan 2.7 Image · 线稿感</option>
          </select>
        </label>
        <button
          type="button"
          className="btn primary"
          onClick={onGenerate}
          disabled={busy || !ready}
        >
          {busy ? <span className="mini-spinner" /> : <Icon name="sparkles" size={16} />}
          {busy
            ? 'AI 正在画…'
            : missing === total
              ? `开始画整本书 · ${total} 张`
              : missing
                ? `继续画剩下的 ${missing} 张`
                : '全部重画'}
        </button>
        {busy ? (
          <button type="button" className="btn ghost small" onClick={onCancel}>停止</button>
        ) : null}
        {!busy && done > 0 ? (
          <button type="button" className="btn ghost small" onClick={onRedrawCover}>
            <Icon name="sparkles" size={14} /> 只重画封面
          </button>
        ) : null}
      </div>
      {busy && progress ? (
        <div className="art-progress">
          <div className="art-progress-bar"><span style={{ width: `${Math.round((progress.done / Math.max(1, progress.total)) * 100)}%` }} /></div>
          <span>{progress.label}</span>
        </div>
      ) : null}
      {!ready ? (
        <div className="art-panel-error">
          <span>{capability ? (capability.error || 'AI 画图服务还没有就绪') : '正在检查 AI 画图服务…'}</span>
          {capability ? <button type="button" className="text-button" onClick={onOpenSettings}>检查创作引擎设置</button> : null}
        </div>
      ) : null}
      {error ? <p className="form-error">{error}</p> : null}
      <p className="art-panel-foot">
        <Icon name="lock" size={12} /> 图片由 DSH Host 调用百炼 qwen-image / wan 生成，完成后按成品尺寸保存在本机。
      </p>
    </section>
  )
}

function StoryboardStep({ book, onUpdate, onNext, onPrev, onOpenSettings, onToast }) {
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState(null)
  const [dragIndex, setDragIndex] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [artBusy, setArtBusy] = useState(false)
  const [artProgress, setArtProgress] = useState(null)
  const [artError, setArtError] = useState('')
  const [capability, setCapability] = useState(null)
  const [artModel, setArtModel] = useState(book.artModel || IMAGE_MODEL)
  const [pageBusy, setPageBusy] = useState(null)
  const [pendingSize, setPendingSize] = useState(null)
  const abortRef = useRef(null)

  useEffect(() => {
    let alive = true
    fetchImageCapability().then((next) => {
      if (alive) setCapability(next)
    })
    return () => {
      alive = false
    }
  }, [])

  const artTotal = book.pages.length + 1
  const artDone = (book.coverImage ? 1 : 0) + book.pages.filter((page) => page.image).length

  function applySize(nextSize, clearArt) {
    const normalized = normalizeBookSize(nextSize)
    if (!clearArt) {
      onUpdate({ size: normalized })
      return
    }
    onUpdate((current) => {
      const pages = current.pages.map((page) => {
        const { image, imagePrompt, imageModel, ...rest } = page
        return rest
      })
      const {
        coverImage,
        coverPrompt,
        coverModel,
        artReference,
        artReferencePrompt,
        artGeneratedAt,
        ...rest
      } = current
      return {
        ...rest,
        size: normalized,
        pages,
        artStatus: 'draft',
        artError: '',
      }
    })
  }

  function handleSizeChange(nextSize) {
    if (artBusy || pageBusy) return
    const normalized = normalizeBookSize(nextSize)
    if (sameAspect(book.size, normalized)) {
      onUpdate({ size: normalized })
      return
    }
    if (artDone === 0) {
      applySize(normalized, true)
      return
    }
    setPendingSize(normalized)
  }

  function confirmSizeChange() {
    if (!pendingSize) return
    applySize(pendingSize, true)
    setPendingSize(null)
    onToast?.('尺寸已更新，旧插画已清空，请按新尺寸重新画')
  }

  async function paintAll() {
    if (artBusy) return
    setArtBusy(true)
    setArtError('')
    setArtProgress({ done: 0, total: artTotal, label: '准备画图' })
    const controller = new AbortController()
    abortRef.current = controller
    const onlyMissing = artDone > 0 && artDone < artTotal
    try {
      await generateBookIllustrations(book, {
        model: artModel,
        signal: controller.signal,
        onlyMissing,
        onProgress: setArtProgress,
        onReference: (result) => {
          onUpdate((current) => ({
            ...current,
            artReference: result.image,
            artReferencePrompt: result.prompt,
            artStatus: 'partial',
          }))
        },
        onCover: (result) => {
          onUpdate((current) => ({
            ...current,
            coverImage: result.image,
            coverPrompt: result.prompt,
            coverModel: result.model,
            artStatus: 'partial',
            artError: '',
          }))
        },
        onPage: (page, result) => {
          onUpdate((current) => ({
            ...current,
            pages: current.pages.map((item) => (
              item.id === page.id
                ? { ...item, image: result.image, imagePrompt: result.prompt, imageModel: result.model }
                : item
            )),
            artStatus: 'partial',
            artError: '',
          }))
        },
      })
      onUpdate((current) => ({
        ...current,
        artStatus: 'ready',
        artModel,
        artGeneratedAt: new Date().toISOString(),
        artError: '',
      }))
      onToast?.('AI 插画已经画好，可以翻书了')
    } catch (error) {
      if (controller.signal.aborted) {
        onUpdate({ artStatus: 'partial' })
        onToast?.('已经停止 AI 画图，画好的页会保留')
      } else {
        setArtError(error.message || 'AI 画图失败')
        onUpdate({ artStatus: 'error', artError: error.message || 'AI 画图失败' })
        onToast?.(error.message || 'AI 画图失败', 'error')
      }
    } finally {
      setArtBusy(false)
      setArtProgress(null)
      abortRef.current = null
    }
  }

  async function redrawCover() {
    if (artBusy) return
    setArtBusy(true)
    setArtError('')
    setArtProgress({ done: 0, total: 1, label: '正在重画封面' })
    try {
      const result = await generateOneIllustration(book, book.pages[0], {
        cover: true,
        model: artModel,
        referenceImage: book.artReference || book.coverImage,
      })
      onUpdate((current) => ({
        ...current,
        coverImage: result.image,
        coverPrompt: result.prompt,
        coverModel: result.model,
        updatedAt: new Date().toISOString(),
      }))
      onToast?.({ message: '封面重画好了', tone: 'success' })
    } catch (error) {
      setArtError(error.message || '重画封面失败')
    } finally {
      setArtBusy(false)
      setArtProgress(null)
    }
  }

  async function paintPage(page) {
    if (artBusy || pageBusy) return
    setPageBusy(page.id)
    setArtError('')
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const result = await generateOneIllustration(book, page, {
        model: artModel,
        referenceImage: book.artReference || book.coverImage,
        signal: controller.signal,
      })
      onUpdate((current) => ({
        ...current,
        pages: current.pages.map((item) => (
          item.id === page.id
            ? { ...item, image: result.image, imagePrompt: result.prompt, imageModel: result.model }
            : item
        )),
        artStatus: 'partial',
        artError: '',
      }))
      onToast?.(`第 ${book.pages.findIndex((item) => item.id === page.id) + 1} 页画好了`)
    } catch (error) {
      if (!controller.signal.aborted) {
        setArtError(error.message || '这一页画失败了')
        onToast?.(error.message || '这一页画失败了', 'error')
      }
    } finally {
      setPageBusy(null)
      abortRef.current = null
    }
  }

  function cancelArt() {
    abortRef.current?.abort()
  }

  function move(index, direction) {
    const target = index + direction
    if (target < 0 || target >= book.pages.length) return
    const pages = [...book.pages]
    const [item] = pages.splice(index, 1)
    pages.splice(target, 0, item)
    onUpdate({ pages })
  }

  function drop(index) {
    if (dragIndex === null || dragIndex === index) return
    const pages = [...book.pages]
    const [item] = pages.splice(dragIndex, 1)
    pages.splice(index, 0, item)
    onUpdate({ pages })
    setDragIndex(null)
  }

  function openEditor(page) {
    setEditing(page.id)
    setDraft({
      text: page.text,
      dialogue: page.dialogue || '',
      description: page.visual || page.scene?.description || '',
      setting: page.scene?.setting || 'garden',
      time: page.scene?.time || 'day',
    })
  }

  function saveEditor() {
    const pages = book.pages.map((page) => {
      if (page.id !== editing) return page
      const base = { ...page.scene, setting: draft.setting, time: draft.time }
      const visual = draft.description.trim()
      const scene = reinterpretScene(visual, base)
      return {
        ...page,
        text: draft.text,
        dialogue: draft.dialogue || '',
        visual,
        scene: { ...scene, description: visual },
      }
    })
    onUpdate({ pages })
    setEditing(null)
    setDraft(null)
  }

  function addPage() {
    const last = book.pages[book.pages.length - 1]
    const page = {
      id: `page-${Date.now()}`,
      text: '新的一页。故事从这里继续……',
      scene: {
        ...last.scene,
        composition: ((last.scene?.composition || 0) + 2) % 4,
        description: `新的画面：${last.scene?.description || ''}`,
      },
      artSeed: Date.now(),
    }
    onUpdate({ pages: [...book.pages, page] })
    setTimeout(() => openEditor(page), 50)
  }

  function deletePage() {
    if (!deleteTarget) return
    onUpdate({ pages: book.pages.filter((page) => page.id !== deleteTarget) })
    setDeleteTarget(null)
  }

  const activePage = book.pages.find((page) => page.id === editing)
  return (
    <div className="step-panel">
      <div className="step-heading row-heading">
        <div>
          <span className="eyebrow">STEP 04 · THE STORYBOARD</span>
          <h2>把 {book.pages.length} 页排成一条呼吸</h2>
          <p>拖动卡片调整顺序，点“改一改”编辑文字和画面。每一页都可以重新画。</p>
        </div>
        <button type="button" className="btn secondary small" onClick={addPage}>
          <Icon name="plus" size={15} /> 加一页
        </button>
      </div>

      <BookSizePanel
        size={book.size}
        disabled={artBusy || Boolean(pageBusy)}
        onChange={handleSizeChange}
      />

      <ArtPanel
        book={book}
        done={artDone}
        total={artTotal}
        busy={artBusy}
        progress={artProgress}
        error={artError}
        capability={capability}
        model={artModel}
        onModel={setArtModel}
        onGenerate={paintAll}
        onCancel={cancelArt}
        onOpenSettings={onOpenSettings}
        onRedrawCover={redrawCover}
      />

      <div className="storyboard-grid">
        {book.pages.map((page, index) => (
          <article
            className={`board-card ${dragIndex === index ? 'dragging' : ''}`}
            key={page.id}
            draggable
            onDragStart={() => setDragIndex(index)}
            onDragEnd={() => setDragIndex(null)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => drop(index)}
          >
            <div className="board-art" style={bookSizeStyle(book.size)}>
              <PageVisual book={book} page={page} index={index} total={book.pages.length} generating={pageBusy === page.id} />
              <span className="board-index">{String(index + 1).padStart(2, '0')}</span>
              <span className={`board-ai-badge ${page.image ? 'is-ready' : ''}`}>
                {pageBusy === page.id ? 'AI 正在画' : page.image ? 'AI 已画' : 'AI 待画'}
              </span>
              <div className="board-hover-actions">
                <button type="button" onClick={() => openEditor(page)}><Icon name="edit" size={14} /> 改一改</button>
                <button type="button" onClick={() => paintPage(page)} disabled={artBusy || Boolean(pageBusy)}>
                  {pageBusy === page.id ? <span className="mini-spinner" /> : <Icon name="sparkles" size={14} />}
                  {pageBusy === page.id ? '正在画' : 'AI 重画'}
                </button>
              </div>
            </div>
            <div className="board-caption">
              <p>{page.text}</p>
              {page.visual || page.scene?.description ? (
                <p className="board-visual" title={page.visual || page.scene?.description}>
                  <span>画面</span>{page.visual || page.scene?.description}
                </p>
              ) : null}
              <div className="board-tools">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label="往前移"><Icon name="up" size={14} /></button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === book.pages.length - 1} aria-label="往后移"><Icon name="down" size={14} /></button>
                <span className="drag-grip">⠿</span>
                <button
                  type="button"
                  className="danger-icon"
                  onClick={() => setDeleteTarget(page.id)}
                  disabled={book.pages.length <= 3}
                  aria-label="删除这一页"
                >
                  <Icon name="trash" size={14} />
                </button>
              </div>
            </div>
          </article>
        ))}
        <button type="button" className="board-add" onClick={addPage}>
          <span><Icon name="plus" size={24} /></span>
          <strong>再加一页</strong>
          <small>让故事多一个转弯</small>
        </button>
      </div>

      <div className="storyboard-footnote">
        <Icon name="leaf" size={15} />
        <span>每一页都由 AI 重新绘制；点“AI 重画”会按这一页的文字和画面描述再画一张。</span>
        <button type="button" className="text-button" onClick={onOpenSettings}>
          <Icon name="wand" size={14} /> 创作引擎设置
        </button>
      </div>

      <StepFooter onPrev={onPrev} onNext={onNext} nextLabel="装订成书" />

      <Modal
        open={Boolean(editing && draft)}
        onClose={() => setEditing(null)}
        eyebrow={`第 ${book.pages.findIndex((page) => page.id === editing) + 1} 页`}
        title="改一改这一页"
        size="lg"
        footer={
          <>
            <button type="button" className="btn ghost" onClick={() => setEditing(null)}>取消</button>
            <button type="button" className="btn primary" onClick={saveEditor}>保存这一页</button>
          </>
        }
      >
        {draft ? (
          <div className="page-editor">
            <div className="page-editor-preview">
              {activePage ? <PageVisual book={book} page={{ ...activePage, text: draft.text, scene: reinterpretScene(draft.description, { ...activePage.scene, setting: draft.setting, time: draft.time }) }} index={book.pages.findIndex((page) => page.id === editing)} total={book.pages.length} /> : null}
            </div>
            <div className="page-editor-fields">
              <label className="field">
                <span>这一页的文字</span>
                <textarea value={draft.text} onChange={(event) => setDraft({ ...draft, text: event.target.value })} rows={4} maxLength={240} />
              </label>
              <label className="field">
                <span>画进画面的对白（可留空）</span>
                <input
                  value={draft.dialogue}
                  onChange={(event) => setDraft({ ...draft, dialogue: event.target.value })}
                  placeholder="例：“月亮，我带你回家。”"
                  maxLength={14}
                />
                <small className="field-hint">气泡模式会把这句用手写体画进画面，建议不超过 12 个字</small>
              </label>
              <div className="field-row">
                <label className="field">
                  <span>发生在</span>
                  <select value={draft.setting} onChange={(event) => setDraft({ ...draft, setting: event.target.value })}>
                    {SETTINGS.map((item) => <option value={item.key} key={item.key}>{item.label}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>光线</span>
                  <select value={draft.time} onChange={(event) => setDraft({ ...draft, time: event.target.value })}>
                    {TIMES.map((item) => <option value={item.key} key={item.key}>{item.label}</option>)}
                  </select>
                </label>
              </div>
              <label className="field">
                <span>画面描述（给 AI 看） <small>改这里，插画会跟着变</small></span>
                <textarea
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                  rows={5}
                  placeholder="例如：近景，小满蹲在窗边，双手托腮，眼睛睁大，阿团趴在脚边，月光从左侧照进来"
                />
                <small className="field-hint">写动作、表情、视线、同伴、道具和光线；用逗号分隔，不要写故事句子</small>
              </label>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="删掉这一页？"
        description="这一页的文字和插画都会消失，前后页会自动接上。"
        confirmLabel="删掉这一页"
        onConfirm={deletePage}
      />

      <ConfirmDialog
        open={Boolean(pendingSize)}
        onClose={() => setPendingSize(null)}
        title="换尺寸会清空插画"
        description={`新尺寸的比例和现在不同。更改后会清空现有的 ${artDone} 张插画（文字保留），需要按新尺寸重新画整本书。`}
        confirmLabel="清空插画并换尺寸"
        onConfirm={confirmSizeChange}
      />
    </div>
  )
}

function FinishStep({ book, onRead, onUpdate, onPrev, onExport, onStatusChange, onDelete, onOpenSettings, onRegenerate }) {
  const style = getStyle(book.styleId)
  const published = book.status === 'published'
  const artTotal = book.pages.length + 1
  const artDone = (book.coverImage ? 1 : 0) + book.pages.filter((page) => page.image).length
  const artReady = artDone === artTotal
  return (
    <div className="step-panel finish-panel">
      <div className="step-heading">
        <span className="eyebrow">STEP 05 · THE BOOK</span>
        <h2>它已经是一本书了</h2>
        <p>翻开看看，或者把它放到家庭书架上。也可以导出成 PDF，打印出来放在床头。</p>
      </div>

      {!artReady ? (
        <div className="finish-art-warning">
          <Icon name="sparkles" size={16} />
          <span>还有 {artTotal - artDone} 张 AI 插画没画：封面 + 每一页都由百炼文生图绘制，画完才是一本完整的书。</span>
          <button type="button" className="btn secondary small" onClick={onPrev}>回分镜继续画</button>
        </div>
      ) : null}

      <div className="finish-layout">
        <div className="finish-cover-stage">
          <div className="finish-glow" />
          <button type="button" className="finish-cover" style={bookSizeStyle(book.size)} onClick={onRead} aria-label={`翻开《${book.title}》`}>
            <CoverVisual book={book} showHint />
          </button>
          <span className="finish-cover-shadow" />
          <div className="finish-doodle doodle-a">✦</div>
          <div className="finish-doodle doodle-b">✧</div>
          <div className="finish-doodle doodle-c">☾</div>
        </div>

        <div className="finish-info">
          <div className="finish-title-block">
            <span className="eyebrow">{book.themeLabel} · {style.name}</span>
            <h3>{book.title}</h3>
            <p>{book.subtitle}</p>
            <div className="finish-byline">{book.author ? `文 / ${book.author}` : '文 / 小芽绘本工坊'} · {book.age} 岁 · {sizeLabel(book.size)} · {formatDate(book.createdAt)}</div>
          </div>

          <div className="finish-stats">
            <div><strong>{book.pages.length}</strong><span>页</span></div>
            <div><strong>{book.pages.reduce((sum, page) => sum + page.text.length, 0)}</strong><span>字</span></div>
            <div><strong>{style.name}</strong><span>画风</span></div>
            <div><strong>{published ? '已上架' : book.status === 'unpublished' ? '已下架' : '草稿'}</strong><span>状态</span></div>
          </div>

          <div className="finish-actions">
            <button type="button" className="btn primary big" onClick={onRead}>
              <Icon name="book" size={18} /> 翻开绘本
            </button>
            <button type="button" className="btn secondary big" onClick={() => onStatusChange(book, published ? 'unpublished' : 'published')}>
              <Icon name={published ? 'lock' : 'globe'} size={17} /> {published ? '下架' : '放上书架'}
            </button>
          </div>

          <div className="finish-export">
            <div className="finish-export-head">
              <strong>把书带走</strong>
              <span>文件会直接下载到这台电脑</span>
            </div>
            <div className="export-buttons">
              <button type="button" onClick={() => onExport(book, 'pdf')}>
                <span className="export-icon"><Icon name="print" size={19} /></span>
                <span><strong>PDF</strong><small>打印或留档</small></span>
              </button>
              <button type="button" onClick={() => onExport(book, 'html')}>
                <span className="export-icon"><Icon name="globe" size={19} /></span>
                <span><strong>电子书</strong><small>双击就能读</small></span>
              </button>
              <button type="button" onClick={() => onExport(book, 'json')}>
                <span className="export-icon"><Icon name="download" size={19} /></span>
                <span><strong>数据备份</strong><small>以后还能改</small></span>
              </button>
            </div>
            <p className="export-note"><Icon name="heart" size={13} /> 导出 PDF 会打开打印窗口，在“目标打印机”里选择“另存为 PDF”；页面尺寸 {sizeLabel(book.size)}。</p>
          </div>
        </div>
      </div>

      <div className="finish-more">
        <button type="button" className="text-button" onClick={onPrev}><Icon name="arrowLeft" size={14} /> 回到分镜再改改</button>
        <span className="dot-sep">·</span>
        <button type="button" className="text-button" onClick={onRegenerate}><Icon name="refresh" size={14} /> 换一个故事重来</button>
        <span className="dot-sep">·</span>
        <button type="button" className="text-button" onClick={onOpenSettings}><Icon name="wand" size={14} /> 创作引擎</button>
        <span className="dot-sep">·</span>
        <button type="button" className="text-button danger-text" onClick={() => onDelete(book)}><Icon name="trash" size={14} /> 删除这本书</button>
      </div>
    </div>
  )
}

export function Studio({
  book,
  step,
  onStep,
  onUpdate,
  onBack,
  onRead,
  onStatusChange,
  onDelete,
  onExport,
  onOpenSettings,
  onRegenerate,
  onToast,
  engineLabel,
  aiReady,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const mainRef = useRef(null)
  const style = getStyle(book.styleId)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step, book.id])

  useEffect(() => {
    setMenuOpen(false)
  }, [step])

  const published = book.status === 'published'
  const progress = (step / 5) * 100
  const tip = RAIL_TIPS[step]

  const completion = useMemo(
    () => ({
      1: true,
      2: book.pages.length > 0,
      3: Boolean(book.styleId),
      4: book.pages.length > 0,
      5: true,
    }),
    [book],
  )

  return (
    <div className="studio">
      <header className="studio-topbar">
        <div className="studio-topbar-left">
          <button type="button" className="icon-button" onClick={onBack} aria-label="回到首页"><Icon name="arrowLeft" size={19} /></button>
          <div className="studio-crumbs">
            <span>创作台</span>
            <i>/</i>
            <input
              className="studio-title-input"
              value={book.title}
              onChange={(event) => onUpdate({ title: event.target.value })}
              maxLength={24}
              aria-label="书名"
            />
          </div>
        </div>
        <div className="studio-topbar-right">
          <span className="autosave"><Icon name="check" size={13} /> 已自动保存</span>
          <span className="engine-pill" title={engineLabel}><Icon name="leaf" size={13} /> {aiReady ? (engineLabel.startsWith('DSH') ? engineLabel : 'AI 增强') : '离线引擎'}</span>
          <button type="button" className="btn ghost small" onClick={() => onStatusChange(book, published ? 'unpublished' : 'published')}>
            {published ? '下架' : '上架'}
          </button>
          <button type="button" className="btn primary small" onClick={onRead}>
            <Icon name="book" size={15} /> 翻开
          </button>
          <div className="topbar-menu-wrap">
            <button type="button" className="icon-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="更多操作" aria-expanded={menuOpen}>
              <Icon name="more" size={19} />
            </button>
            {menuOpen ? (
              <>
                <button type="button" className="menu-backdrop local" aria-label="关闭菜单" onClick={() => setMenuOpen(false)} />
                <div className="studio-menu">
                  <button type="button" onClick={() => { setMenuOpen(false); onExport(book, 'pdf') }}><Icon name="print" size={15} /> 导出 PDF</button>
                  <button type="button" onClick={() => { setMenuOpen(false); onExport(book, 'html') }}><Icon name="download" size={15} /> 导出电子书</button>
                  <button type="button" onClick={() => { setMenuOpen(false); onExport(book, 'json') }}><Icon name="download" size={15} /> 备份数据</button>
                  <div className="menu-divider" />
                  <button type="button" className="danger-item" onClick={() => { setMenuOpen(false); onDelete(book) }}><Icon name="trash" size={15} /> 删除这本书</button>
                </div>
              </>
            ) : null}
          </div>
        </div>
        <div className="studio-progress" style={{ width: `${progress}%` }} />
      </header>

      <div className="studio-body">
        <aside className="studio-rail">
          <button type="button" className="rail-book" onClick={onRead}>
            <div className="rail-cover" style={bookSizeStyle(book.size)}><CoverVisual book={book} compact /></div>
            <div className="rail-book-meta">
              <strong>{book.title}</strong>
              <span>{book.pages.length} 页 · {style.name}</span>
            </div>
          </button>
          <ol className="step-list">
            {STEPS.map((item) => (
              <li key={item.n}>
                <button
                  type="button"
                  className={`${step === item.n ? 'active' : ''} ${completion[item.n] && step > item.n ? 'done' : ''}`}
                  onClick={() => onStep(item.n)}
                  aria-current={step === item.n ? 'step' : undefined}
                >
                  <span className="step-bullet">
                    {step > item.n && completion[item.n] ? <Icon name="check" size={13} /> : `0${item.n}`}
                  </span>
                  <span className="step-label"><strong>{item.label}</strong><small>{item.desc}</small></span>
                  {step === item.n ? <span className="step-current-dot" /> : null}
                </button>
              </li>
            ))}
          </ol>
          <div className="rail-tip">
            <span className="rail-tip-label"><Icon name="leaf" size={13} /> 小芽提示</span>
            <p>{tip}</p>
          </div>
        </aside>

        <div className="studio-main" ref={mainRef}>
          <div className="mobile-steps">
            {STEPS.map((item) => (
              <button
                type="button"
                key={item.n}
                className={step === item.n ? 'active' : ''}
                onClick={() => onStep(item.n)}
              >
                <span>{item.n}</span>{item.label}
              </button>
            ))}
          </div>
          <div className="step-content" key={step}>
            {step === 1 ? (
              <IdeaStep book={book} onUpdate={onUpdate} onRegenerate={onRegenerate} />
            ) : null}
            {step === 2 ? (
              <StoryStep book={book} onUpdate={onUpdate} onNext={() => onStep(3)} onPrev={() => onStep(1)} onRegenerate={onRegenerate} />
            ) : null}
            {step === 3 ? (
              <StyleStep book={book} onUpdate={onUpdate} onNext={() => onStep(4)} onPrev={() => onStep(2)} />
            ) : null}
            {step === 4 ? (
              <StoryboardStep book={book} onUpdate={onUpdate} onNext={() => onStep(5)} onPrev={() => onStep(3)} onOpenSettings={onOpenSettings} onToast={onToast} />
            ) : null}
            {step === 5 ? (
              <FinishStep
                book={book}
                onRead={onRead}
                onUpdate={onUpdate}
                onPrev={() => onStep(4)}
                onExport={onExport}
                onStatusChange={onStatusChange}
                onDelete={onDelete}
                onOpenSettings={onOpenSettings}
                onRegenerate={onRegenerate}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
