import { useEffect, useRef, useState } from 'react'
import { getStyle } from '../data/styles.js'
import { bookAspectVars } from '../data/sizes.js'
import { CoverVisual, PageVisual } from './BookVisuals.jsx'
import { Icon } from './Icons.jsx'
import TurnBook from './TurnBook.jsx'

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const handler = () => setMatches(mq.matches)
    handler()
    mq.addEventListener?.('change', handler)
    return () => mq.removeEventListener?.('change', handler)
  }, [query])
  return matches
}

function BlankPage() {
  return <div className="page-visual page-blank" />
}

export function BookViewer({ book, open, onClose, onEdit, onExport, onToast }) {
  const pages = book?.pages || []
  const isMobile = useMediaQuery('(max-width: 760px)')
  const [opened, setOpened] = useState(false)
  const [anchor, setAnchor] = useState(0)
  const [ended, setEnded] = useState(false)
  const [flip, setFlip] = useState(null)
  const [reading, setReading] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const turnRef = useRef(null)
  const [mobileDir, setMobileDir] = useState('next')
  const timerRef = useRef(null)
  const readerRef = useRef(null)
  const dragRef = useRef({ active: false, startX: 0, startY: 0, dx: 0, dy: 0, width: 1, height: 1, corner: null, pointerId: null, moved: false })
  const dragTurnRef = useRef(null)
  const suppressClickRef = useRef(false)
  const [dragging, setDragging] = useState(false)
  const [dragTurn, setDragTurn] = useState(null)
  const style = getStyle(book?.styleId)

  useEffect(() => {
    if (!open) return
    setOpened(false)
    setAnchor(0)
    setEnded(false)
    setFlip(null)
    setReading(false)
    setMobileDir('next')
    setDragging(false)
    setDragTurn(null)
    dragRef.current.active = false
    dragTurnRef.current = null
    suppressClickRef.current = false
  }, [open, book?.id])

  useEffect(() => {
    if (!open) return undefined
    return () => {
      window.speechSynthesis?.cancel()
      clearTimeout(timerRef.current)
    }
  }, [open])

  useEffect(() => {
    // 只同步“进入”事件；部分内嵌浏览器拒绝 Fullscreen API 时会立刻发一次
    // fullscreenchange(null)，不能让它把沉浸全屏状态又冲掉。
    const handler = () => {
      if (document.fullscreenElement) setFullscreen(true)
    }
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const displayAnchor = isMobile ? anchor : anchor - (anchor % 2)
  const leftPage = pages[displayAnchor]
  const rightPage = isMobile ? null : pages[displayAnchor + 1]
  const spreadCount = Math.ceil(pages.length / 2)
  const currentSpread = Math.floor(displayAnchor / 2) + 1

  function stopReading() {
    window.speechSynthesis?.cancel()
    setReading(false)
  }

  function go(direction) {
    if (!opened || flip || timerRef.current) return
    stopReading()
    if (direction > 0) {
      if (isMobile ? anchor >= pages.length - 1 : anchor + 2 >= pages.length) {
        setEnded(true)
        return
      }
      turnRef.current?.next()
    } else if (isMobile ? anchor <= 0 : anchor < 2) {
      setOpened(false)
    } else {
      turnRef.current?.prev()
    }
  }

  function handleTurned(nextAnchor) {
    setAnchor(Math.max(0, Math.min(nextAnchor, pages.length - 1)))
  }

  function updateDragTurn(next) {
    dragTurnRef.current = next
    setDragTurn(next)
  }

  function buildCornerFold(dir, pageWidth, pageHeight, qx, qy) {
    if (pageWidth < 2 || pageHeight < 2) return null
    const qX = Math.max(0, Math.min(pageWidth, qx))
    const qY = Math.max(0, Math.min(pageHeight, qy))

    function measure(forward, t) {
      if (forward) {
        const dx = (qX - pageWidth) * t
        const dy = (qY - pageHeight) * t
        if (dx > -4 || dy > -4) return null
        return {
          dx,
          dy,
          xB: pageWidth + dx / 2 + (dy * dy) / (2 * dx),
          yEdge: pageHeight + dy / 2 + (dx * dx) / (2 * dy),
          qx: pageWidth + dx,
          qy: pageHeight + dy,
        }
      }
      const dx = qX * t
      const dy = (qY - pageHeight) * t
      if (dx < 4 || dy > -4) return null
      return {
        dx,
        dy,
        xB: dx / 2 + (dy * dy) / (2 * dx),
        yEdge: pageHeight + dy / 2 + (dx * dx) / (2 * dy),
        qx: dx,
        qy: pageHeight + dy,
      }
    }

    const forward = dir === 'forward'
    let t = 1
    let m = measure(forward, t)
    if (!m) return null
    // 折线一旦跑出纸边，继续拖只会把纸角压成锐角。
    // 把折点收回到纸边范围内，保证折过去的角始终是原来的 90°。
    if (m.xB < 0 || m.xB > pageWidth || m.yEdge < 0 || m.yEdge > pageHeight) {
      let lo = 0
      let hi = 1
      for (let i = 0; i < 24; i += 1) {
        const mid = (lo + hi) / 2
        const candidate = measure(forward, mid)
        const valid = candidate
          && candidate.xB >= 0
          && candidate.xB <= pageWidth
          && candidate.yEdge >= 0
          && candidate.yEdge <= pageHeight
        if (valid) lo = mid
        else hi = mid
      }
      t = lo
      m = measure(forward, t)
      if (!m) return null
    }

    const xB = m.xB
    const yEdge = m.yEdge
    const depth = forward
      ? Math.max(pageWidth - xB, pageHeight - yEdge)
      : Math.max(xB, pageHeight - yEdge)
    if (!Number.isFinite(depth) || depth < 3) return null

    return {
      mode: 'corner',
      dir,
      pageWidth,
      pageHeight,
      qx: m.qx,
      qy: m.qy,
      xB,
      ...(forward ? { yR: yEdge } : { yL: yEdge }),
      progress: Math.min(1, depth / (Math.min(pageWidth, pageHeight) * 0.62)),
      settling: false,
    }
  }

  function handlePointerDown(event) {
    if (!opened || ended || flip || timerRef.current) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (event.target.closest?.('button, a, input, textarea, select')) return
    stopReading()
    const rect = event.currentTarget.getBoundingClientRect()
    const width = rect.width || 1
    const height = rect.height || 1
    const xRatio = (event.clientX - rect.left) / width
    const yRatio = (event.clientY - rect.top) / height
    const hasNext = isMobile ? anchor < pages.length - 1 : anchor + 2 < pages.length
    const hasPrev = isMobile ? anchor > 0 : anchor >= 2
    let corner = null
    if (yRatio > 0.58) {
      if (isMobile) {
        if (xRatio > 0.62 && hasNext) corner = 'forward'
        else if (xRatio < 0.38 && hasPrev) corner = 'backward'
      } else if (xRatio > 0.75 && hasNext) {
        corner = 'forward'
      } else if (xRatio < 0.25 && hasPrev) {
        corner = 'backward'
      }
    }
    dragRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      dx: 0,
      dy: 0,
      width,
      height,
      corner,
      pointerId: event.pointerId,
      moved: false,
    }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // 某些 WebView 不支持 pointer capture，不影响点击翻页。
    }
  }

  function handlePointerMove(event) {
    const drag = dragRef.current
    if (!drag.active || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true
      setDragging(true)
    }
    if (!drag.moved) return
    if (event.cancelable) event.preventDefault()
    drag.dx = dx
    drag.dy = dy

    if (drag.corner) {
      const pageWidth = isMobile ? drag.width : drag.width / 2
      // 抓住的是纸角：纸角按手指的位移移动，不能一按下就跳到手指位置。
      const cornerX = drag.corner === 'forward' ? pageWidth : 0
      const qx = cornerX + (event.clientX - drag.startX)
      const qy = drag.height + (event.clientY - drag.startY)
      const fold = buildCornerFold(drag.corner, pageWidth, drag.height, qx, qy)
      if (fold) updateDragTurn(fold)
      else if (dragTurnRef.current) updateDragTurn(null)
      return
    }

    if (Math.abs(dx) <= Math.abs(dy)) return
    const dir = dx < 0 ? 'forward' : 'backward'
    const step = isMobile ? 1 : 2
    const canTurn = dir === 'forward'
      ? (isMobile ? anchor < pages.length - 1 : anchor + 2 < pages.length)
      : (isMobile ? anchor > 0 : anchor >= 2)
    if (!canTurn) {
      if (dragTurnRef.current) updateDragTurn(null)
      return
    }
    const progress = Math.min(1, Math.abs(dx) / (drag.width * 0.52))
    updateDragTurn({ mode: 'page', dir, progress, settling: false })
  }

  function finishDrag(event, cancelled = false) {
    const drag = dragRef.current
    if (!drag.active) return
    const { moved, dx, dy } = drag
    drag.active = false
    setDragging(false)
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId)
    } catch {
      // no-op
    }
    if (moved) {
      suppressClickRef.current = true
      setTimeout(() => {
        suppressClickRef.current = false
      }, 320)
    }

    const turn = dragTurnRef.current
    if (turn) {
      const commit = !cancelled && turn.progress >= (turn.mode === 'corner' ? 0.3 : 0.26)
      if (turn.mode === 'corner' && !commit) {
        updateDragTurn(null)
        return
      }
      const settling = turn.mode === 'corner'
        ? { ...turn, progress: 1, settling: true }
        : { ...turn, progress: commit ? 1 : 0, settling: true }
      updateDragTurn(settling)
      const settleMs = turn.mode === 'corner' ? 320 : (commit ? 380 : 230)
      timerRef.current = setTimeout(() => {
        if (commit) {
          const step = isMobile ? 1 : 2
          setAnchor(anchor + (turn.dir === 'forward' ? step : -step))
          setMobileDir(turn.dir === 'forward' ? 'next' : 'prev')
        }
        updateDragTurn(null)
        timerRef.current = null
      }, settleMs)
      return
    }

    if (!cancelled && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.1) {
      go(dx < 0 ? 1 : -1)
    }
  }

  function handleStageClick(event) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    if (!opened || ended || flip || timerRef.current) return
    if (event.target.closest?.('button, a')) return
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - rect.left) / rect.width
    go(ratio < (isMobile ? 0.25 : 0.5) ? -1 : 1)
  }

  function readAloud() {
    if (!window.speechSynthesis) {
      onToast?.({ message: '这个浏览器暂时不支持朗读', tone: 'error' })
      return
    }
    if (reading) {
      stopReading()
      return
    }
    const text = isMobile
      ? pages[anchor]?.text
      : `${pages[displayAnchor]?.text || ''} ${pages[displayAnchor + 1]?.text || ''}`
    if (!text) return
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'
    utterance.rate = 0.86
    utterance.pitch = 1.03
    const voices = window.speechSynthesis.getVoices()
    const voice = voices.find((item) => item.lang?.toLowerCase().startsWith('zh'))
    if (voice) utterance.voice = voice
    utterance.onend = () => setReading(false)
    utterance.onerror = () => setReading(false)
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
    setReading(true)
  }

  async function toggleFullscreen() {
    if (fullscreen) {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.().catch(() => {})
      }
      setFullscreen(false)
      onToast?.({ message: '已退出全屏', tone: 'info', duration: 1600 })
      return
    }
    try {
      if (!document.fullscreenElement && readerRef.current?.requestFullscreen) {
        await readerRef.current.requestFullscreen()
      }
      setFullscreen(true)
      onToast?.({ message: '已进入全屏，按 Esc 退出', tone: 'success', duration: 2200 })
    } catch {
      // 插件面板可能不允许 Fullscreen API，退回整屏阅读层。
      setFullscreen(true)
      onToast?.({ message: '已进入沉浸阅读，按 Esc 退出', tone: 'success', duration: 2200 })
    }
  }

  useEffect(() => {
    if (!open) return undefined
    const handler = (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        go(1)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        go(-1)
      } else if (event.key === 'Escape') {
        if (document.fullscreenElement) return
        if (fullscreen) {
          setFullscreen(false)
          return
        }
        onClose()
      } else if (event.key === ' ') {
        event.preventDefault()
        readAloud()
      } else if (event.key.toLowerCase() === 'f') {
        toggleFullscreen()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  })

  if (!open || !book) return null

  const nextLeft = pages[anchor + 2]
  const nextRight = pages[anchor + 3]
  const prevLeft = pages[anchor - 2]
  const prevRight = pages[anchor - 1]
  const cornerFold = dragTurn?.mode === 'corner' ? dragTurn : null
  const cornerPageIndex = cornerFold
    ? (cornerFold.dir === 'forward' ? anchor + 1 : anchor)
    : null
  const cornerPage = cornerPageIndex == null ? null : pages[cornerPageIndex]
  const cornerBackIndex = cornerFold
    ? (cornerFold.dir === 'forward'
        ? anchor + (isMobile ? 1 : 2)
        : anchor - 1)
    : -1
  const cornerBackPage = cornerBackIndex >= 0 ? pages[cornerBackIndex] : null

  // 折角只是把这张纸翻过来，露出的是同一张纸的背面。
  // 底下不能再换成“下一页”，否则会像玻璃一样透到后一页。
  const dragLeftPage = cornerFold?.dir === 'backward'
    ? cornerBackPage
    : dragTurn?.dir === 'backward'
      ? (isMobile ? pages[anchor - 1] : prevLeft)
      : dragTurn?.dir === 'forward' && isMobile
        ? pages[anchor + 1]
        : leftPage
  const dragRightPage = cornerFold?.dir === 'forward'
    ? cornerBackPage
    : dragTurn?.dir === 'forward' ? nextRight : rightPage
  const visualLeft = dragTurn ? dragLeftPage : leftPage
  const visualRight = dragTurn ? dragRightPage : rightPage
  const visualLeftIndex = pages.indexOf(visualLeft)
  const visualRightIndex = pages.indexOf(visualRight)

  const cornerClip = cornerFold
    ? (cornerFold.dir === 'forward'
        ? `polygon(0px 0px, ${cornerFold.pageWidth}px 0px, ${cornerFold.pageWidth}px ${cornerFold.yR}px, ${cornerFold.xB}px ${cornerFold.pageHeight}px, 0px ${cornerFold.pageHeight}px)`
        : `polygon(0px 0px, ${cornerFold.pageWidth}px 0px, ${cornerFold.pageWidth}px ${cornerFold.pageHeight}px, ${cornerFold.xB}px ${cornerFold.pageHeight}px, 0px ${cornerFold.yL}px)`)
    : 'none'
  const cornerFlapClip = cornerFold
    ? (cornerFold.dir === 'forward'
        ? `polygon(${cornerFold.qx}px ${cornerFold.qy}px, ${cornerFold.xB}px ${cornerFold.pageHeight}px, ${cornerFold.pageWidth}px ${cornerFold.yR}px)`
        : `polygon(${cornerFold.qx}px ${cornerFold.qy}px, ${cornerFold.xB}px ${cornerFold.pageHeight}px, 0px ${cornerFold.yL}px)`)
    : 'none'
  const cornerGapClip = cornerFold
    ? (cornerFold.dir === 'forward'
        ? `polygon(${cornerFold.pageWidth}px ${cornerFold.pageHeight}px, ${cornerFold.xB}px ${cornerFold.pageHeight}px, ${cornerFold.pageWidth}px ${cornerFold.yR}px)`
        : `polygon(0px ${cornerFold.pageHeight}px, ${cornerFold.xB}px ${cornerFold.pageHeight}px, 0px ${cornerFold.yL}px)`)
    : 'none'
  const cornerShadeAngle = cornerFold
    ? (
        Math.atan2(
          (cornerFold.dir === 'forward' ? cornerFold.yR : cornerFold.yL) - cornerFold.pageHeight,
          (cornerFold.dir === 'forward' ? cornerFold.pageWidth : 0) - cornerFold.xB,
        ) * 180 / Math.PI + 90
      )
    : 90

  return (
    <div
      className={`reader ${fullscreen ? 'is-fullscreen' : ''}`}
      ref={readerRef}
      style={{
        '--reader-paper': style.paper,
        '--reader-ink': style.ink,
        '--reader-accent': style.accent,
        ...bookAspectVars(book?.size),
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${book.title} 绘本阅读`}
    >
      <div className="reader-texture" />
      <header className="reader-topbar">
        <div className="reader-topbar-left">
          <button type="button" className="reader-icon-button" onClick={onClose} aria-label="关闭绘本">
            <Icon name="close" size={20} />
          </button>
          <div className="reader-title-block">
            <strong>{book.title}</strong>
            <span>{style.name} · {book.age} 岁</span>
          </div>
        </div>
        <div className="reader-topbar-center">
          {opened ? (ended ? '封底' : isMobile ? `第 ${anchor + 1} / ${pages.length} 页` : `第 ${currentSpread} / ${spreadCount} 个跨页`) : '封面'}
        </div>
        <div className="reader-topbar-right">
          <button
            type="button"
            className={`reader-tool ${reading ? 'active' : ''}`}
            onClick={readAloud}
            title={reading ? '停止朗读' : '朗读这一页'}
          >
            <Icon name={reading ? 'pause' : 'speaker'} size={18} />
            <span>{reading ? '停止' : '朗读'}</span>
          </button>
          <button type="button" className="reader-tool" onClick={() => onExport?.(book, 'pdf')} title="导出 PDF">
            <Icon name="print" size={18} />
            <span>导出</span>
          </button>
          <button
            type="button"
            className={`reader-tool ${fullscreen ? 'active' : ''}`}
            onClick={toggleFullscreen}
            title={fullscreen ? '退出全屏' : '全屏'}
            aria-pressed={fullscreen}
          >
            <Icon name="fullscreen" size={18} />
            <span>{fullscreen ? '退出' : '全屏'}</span>
          </button>
          {onEdit ? (
            <button type="button" className="reader-tool" onClick={() => { onClose(); onEdit(book) }} title="编辑">
              <Icon name="edit" size={18} />
              <span>编辑</span>
            </button>
          ) : null}
        </div>
      </header>

      <div className="reader-stage">
        {!opened ? (
          <div className="reader-cover-wrap">
            <span className="cover-kicker-top">小芽绘本工坊 · 原创图画书</span>
            <button type="button" className="reader-cover" onClick={() => { setOpened(true); setAnchor(0); setEnded(false) }}>
              <CoverVisual book={book} />
              <span className="cover-sheen" />
            </button>
            <button type="button" className="open-book-button" onClick={() => setOpened(true)}>
              <Icon name="book" size={17} /> 翻开这本书
            </button>
            <p className="cover-hint">点击封面，或按 → 开始阅读</p>
          </div>
        ) : ended ? (
          <div className="reader-end">
            <span className="reader-end-stars">✦ ✧ ✦</span>
            <span className="reader-end-kicker">THE END</span>
            <h2>故事读完了</h2>
            <p>《{book.title}》<br />{book.author ? `文 / ${book.author}` : '文 / 小芽绘本工坊'}</p>
            <div className="reader-end-actions">
              <button type="button" className="btn primary" onClick={() => { setEnded(false); setAnchor(0); setOpened(true) }}>
                <Icon name="refresh" size={16} /> 再读一遍
              </button>
              <button type="button" className="btn ghost light" onClick={onClose}>回到书架</button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" className="reader-arrow left" onClick={() => go(-1)} aria-label="上一页">
              <Icon name="chevronLeft" size={24} />
            </button>

            {false ? (
            <div
              className={`book-stage ${isMobile ? 'mobile' : 'desktop'} ${flip ? 'is-flipping' : ''} ${dragging ? 'is-dragging' : ''}`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={(event) => finishDrag(event)}
              onPointerCancel={(event) => finishDrag(event, true)}
              onClick={handleStageClick}
            >
              <div className="book-object">
                <div className="book-pages">
                  <div
                    className={`book-half left ${isMobile ? `mobile-enter-${mobileDir}` : ''}`}
                    key={`left-${anchor}`}
                    title={isMobile ? '点击翻到下一页' : '点击翻到上一页'}
                  >
                    {flip?.dir === 'backward' && prevLeft ? (
                      <PageVisual book={book} page={prevLeft} index={anchor - 2} total={pages.length} />
                    ) : visualLeft ? (
                      <PageVisual
                        book={book}
                        page={visualLeft}
                        index={visualLeftIndex >= 0 ? visualLeftIndex : displayAnchor}
                        total={pages.length}
                      />
                    ) : <BlankPage />}
                  </div>
                  {!isMobile ? (
                    <div
                      className="book-half right"
                      title="点击翻到下一页"
                    >
                      {flip?.dir === 'forward' && nextRight ? (
                        <PageVisual book={book} page={nextRight} index={anchor + 3} total={pages.length} />
                      ) : visualRight ? (
                        <PageVisual
                          book={book}
                          page={visualRight}
                          index={visualRightIndex >= 0 ? visualRightIndex : displayAnchor + 1}
                          total={pages.length}
                        />
                      ) : <BlankPage />}
                    </div>
                  ) : null}
                  <div className="book-gutter" />
                </div>

                {cornerFold ? (
                  <div
                    className={`corner-peel ${cornerFold.dir} ${cornerFold.settling ? 'settling' : 'live'}`}
                    aria-hidden="true"
                  >
                    <div className="corner-flap-shadow" style={{ clipPath: cornerFlapClip }} />
                    <div className="corner-page" style={{ clipPath: cornerClip }}>
                      {cornerPage ? (
                        <PageVisual
                          book={book}
                          page={cornerPage}
                          index={cornerPageIndex}
                          total={pages.length}
                        />
                      ) : null}
                    </div>
                    <div className="corner-gap-shadow" style={{ clipPath: cornerGapClip }} />
                    <svg
                      className="corner-crease-svg"
                      viewBox={`0 0 ${cornerFold.pageWidth} ${cornerFold.pageHeight}`}
                      preserveAspectRatio="none"
                    >
                      <line
                        className="corner-crease-glow"
                        x1={cornerFold.xB}
                        y1={cornerFold.pageHeight}
                        x2={cornerFold.dir === 'forward' ? cornerFold.pageWidth : 0}
                        y2={cornerFold.dir === 'forward' ? cornerFold.yR : cornerFold.yL}
                      />
                      <line
                        x1={cornerFold.xB}
                        y1={cornerFold.pageHeight}
                        x2={cornerFold.dir === 'forward' ? cornerFold.pageWidth : 0}
                        y2={cornerFold.dir === 'forward' ? cornerFold.yR : cornerFold.yL}
                      />
                      <line
                        className="corner-free-edge"
                        x1={cornerFold.qx}
                        y1={cornerFold.qy}
                        x2={cornerFold.xB}
                        y2={cornerFold.pageHeight}
                      />
                      <line
                        className="corner-free-edge"
                        x1={cornerFold.qx}
                        y1={cornerFold.qy}
                        x2={cornerFold.dir === 'forward' ? cornerFold.pageWidth : 0}
                        y2={cornerFold.dir === 'forward' ? cornerFold.yR : cornerFold.yL}
                      />
                    </svg>
                    <div
                      className="corner-flap"
                      style={{
                        clipPath: cornerFlapClip,
                        '--tip-x': `${cornerFold.qx}px`,
                        '--tip-y': `${cornerFold.qy}px`,
                        '--shade-angle': `${cornerShadeAngle}deg`,
                      }}
                    >
                      {cornerBackPage?.image ? (
                        <img
                          className="corner-flap-image"
                          src={cornerBackPage.image}
                          alt=""
                          draggable="false"
                        />
                      ) : null}
                      <span className="corner-flap-shine" />
                    </div>
                  </div>
                ) : dragTurn ? (
                  <div
                    className={`turn-sheet drag ${dragTurn.dir} ${dragTurn.settling ? 'settling' : 'live'}`}
                    style={{ '--turn-progress': dragTurn.progress }}
                  >
                    <div className="turn-face front">
                      {dragTurn.dir === 'forward' && pages[anchor + 1] ? (
                        <PageVisual book={book} page={pages[anchor + 1]} index={anchor + 1} total={pages.length} />
                      ) : null}
                      {dragTurn.dir === 'backward' && pages[anchor] ? (
                        <PageVisual book={book} page={pages[anchor]} index={anchor} total={pages.length} />
                      ) : null}
                    </div>
                    <div className="turn-face back">
                      {dragTurn.dir === 'forward' && pages[anchor + (isMobile ? 1 : 2)] ? (
                        <PageVisual
                          book={book}
                          page={pages[anchor + (isMobile ? 1 : 2)]}
                          index={anchor + (isMobile ? 1 : 2)}
                          total={pages.length}
                        />
                      ) : null}
                      {dragTurn.dir === 'backward' && pages[anchor - 1] ? (
                        <PageVisual book={book} page={pages[anchor - 1]} index={anchor - 1} total={pages.length} />
                      ) : null}
                    </div>
                    <div className="turn-shade" />
                  </div>
                ) : flip ? (
                  <div className={`turn-sheet ${flip.dir}`}>
                    <div className="turn-face front">
                      {flip.dir === 'forward' && pages[flip.from + 1] ? (
                        <PageVisual book={book} page={pages[flip.from + 1]} index={flip.from + 1} total={pages.length} />
                      ) : null}
                      {flip.dir === 'backward' && pages[flip.from] ? (
                        <PageVisual book={book} page={pages[flip.from]} index={flip.from} total={pages.length} />
                      ) : null}
                    </div>
                    <div className="turn-face back">
                      {flip.dir === 'forward' && nextLeft ? (
                        <PageVisual book={book} page={nextLeft} index={flip.from + 2} total={pages.length} />
                      ) : null}
                      {flip.dir === 'backward' && prevRight ? (
                        <PageVisual book={book} page={prevRight} index={flip.from - 1} total={pages.length} />
                      ) : null}
                    </div>
                    <div className="turn-shade" />
                  </div>
                ) : null}
              </div>
              <span className="book-shadow" />
            </div>
            ) : (
              <TurnBook
                ref={turnRef}
                pages={pages}
                book={book}
                anchor={anchor}
                single={isMobile}
                onTurned={handleTurned}
              />
            )}

            <button type="button" className="reader-arrow right" onClick={() => go(1)} aria-label="下一页">
              <Icon name="chevronRight" size={24} />
            </button>
          </>
        )}
      </div>

      {opened && !ended ? (
        <footer className="reader-footer">
          <div className="reader-progress">
            <div className="reader-progress-track">
              <span style={{ width: `${((displayAnchor + (isMobile ? 1 : 2)) / pages.length) * 100}%` }} />
            </div>
            <span>{isMobile ? `${anchor + 1} / ${pages.length}` : `${displayAnchor + 1}–${Math.min(displayAnchor + 2, pages.length)} / ${pages.length}`}</span>
          </div>
          <div className="reader-controls">
            <button type="button" className="reader-page-button" onClick={() => go(-1)}>
              <Icon name="chevronLeft" size={18} /> 上一页
            </button>
            <button type="button" className="reader-page-button" onClick={() => go(1)}>
              下一页 <Icon name="chevronRight" size={18} />
            </button>
          </div>
          <span className="reader-keyhint">点击 / 拖动翻页 · 右下角可捏起折页 · ← →</span>
        </footer>
      ) : null}

      <div className="reader-corner-star star-one">✦</div>
      <div className="reader-corner-star star-two">✧</div>
    </div>
  )
}
