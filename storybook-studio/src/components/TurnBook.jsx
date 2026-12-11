import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import $ from 'jquery'
import 'turn.js'

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function renderPage(page, index) {
  const artStyle = page?.image
    ? ` style="background-image:url('${page.image}');background-size:cover;background-position:center;"`
    : ''
  const placeholder = page?.image ? '' : '<div class="turn-page-placeholder">AI 插画待生成</div>'
  return `<div class="turn-page">
    <div class="turn-page-inner"${artStyle}>
      ${placeholder}
      <div class="turn-page-copy">
        <p>${escapeHtml(page?.text)}</p>
      </div>
      <span class="turn-page-folio">${index + 1}</span>
    </div>
  </div>`
}

const TurnBook = forwardRef(function TurnBook({ pages, book, anchor, single = false, onTurned }, ref) {
  const hostRef = useRef(null)
  const turnRef = useRef(null)
  const onTurnedRef = useRef(onTurned)
  const initialAnchorRef = useRef(anchor)
  const pointerRef = useRef({ x: 0, y: 0, moved: false })
  onTurnedRef.current = onTurned

  useImperativeHandle(ref, () => ({
    next: () => turnRef.current?.turn('next'),
    prev: () => turnRef.current?.turn('previous'),
    page: (page) => turnRef.current?.turn('page', page),
    view: () => turnRef.current?.turn('view'),
  }), [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const pageHtml = pages.map((page, index) => renderPage(page, index)).join('')
    host.innerHTML = `<div class="turn-page turn-page-blank"></div>${pageHtml}`
    const $host = $(host)
    turnRef.current = $host
    const initialPage = Math.min(pages.length + 1, initialAnchorRef.current + 2)

    const when = {
      turned: () => {
        const view = $host.turn('view')
        const nextAnchor = Math.max(0, (view?.[0] || 2) - 2)
        onTurnedRef.current?.(nextAnchor, view)
      },
    }

    const rect = host.getBoundingClientRect()
    const width = Math.round(rect.width) || (single ? 540 : 1080)
    const height = Math.round(rect.height) || 675
    $host.turn({
      width,
      height,
      display: single ? 'single' : 'double',
      acceleration: true,
      gradients: true,
      elevation: 55,
      duration: 720,
      page: initialPage,
      when,
    })

    const observer = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect
      if (!box || !turnRef.current) return
      const nextWidth = Math.round(box.width)
      const nextHeight = Math.round(box.height)
      if (nextWidth > 0 && nextHeight > 0) {
        $host.turn('size', nextWidth, nextHeight)
      }
    })
    observer.observe(host)

    return () => {
      observer.disconnect()
      try { $host.turn('destroy') } catch { /* noop */ }
      turnRef.current = null
      host.innerHTML = ''
    }
  }, [pages, book?.id, single])

  useEffect(() => {
    const host = turnRef.current
    if (!host) return
    const target = Math.min(pages.length + 1, anchor + 2)
    const view = host.turn('view')
    if (!view || view[0] !== target) {
      host.turn('page', target)
    }
  }, [anchor, pages.length])

  function handlePointerDown(event) {
    pointerRef.current = { x: event.clientX, y: event.clientY, moved: false }
  }

  function handlePointerMove(event) {
    const start = pointerRef.current
    if (Math.abs(event.clientX - start.x) > 8 || Math.abs(event.clientY - start.y) > 8) {
      start.moved = true
    }
  }

  function handleClick(event) {
    if (pointerRef.current.moved) {
      pointerRef.current.moved = false
      return
    }
    const host = hostRef.current
    if (!host) return
    const rect = host.getBoundingClientRect()
    const leftHalf = event.clientX - rect.left < rect.width / 2
    if (leftHalf) turnRef.current?.turn('previous')
    else turnRef.current?.turn('next')
  }

  return (
    <div
      className={`turn-book-stage ${single ? 'single' : 'double'}`}
      ref={hostRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onClick={handleClick}
    />
  )
})

export default TurnBook
