import { getStyle } from '../data/styles.js'
import { normalizeBookSize } from '../data/sizes.js'

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function pageArt(page) {
  if (page.image) {
    return `<img src="${page.image}" alt="${escapeHtml(page.text)}">`
  }
  return '<div class="ai-placeholder"><b>AI 插画待生成</b><span>回分镜页点“开始画整本书”</span></div>'
}

function renderPage(page, index) {
  return `<article class="page">
    <div class="art">${pageArt(page)}</div>
    <div class="paper">
      <p>${escapeHtml(page.text)}</p>
      <span class="folio">${index + 1}</span>
    </div>
  </article>`
}

export function buildStandaloneHTML(book, options = {}) {
  const style = getStyle(book.styleId)
  const bookSize = normalizeBookSize(book.size)
  const pageRatio = `${bookSize.widthMm} / ${bookSize.heightMm}`
  const pages = book.pages || []
  const coverArt = book.coverImage
    ? `<img src="${book.coverImage}" alt="${escapeHtml(book.title)}">`
    : '<div class="ai-placeholder"><b>AI 封面待绘制</b><span>回分镜页点“开始画整本书”</span></div>'
  const spreads = []
  for (let i = 0; i < pages.length; i += 2) {
    spreads.push(`<section class="spread">${renderPage(pages[i], i)}${pages[i + 1] ? renderPage(pages[i + 1], i + 1) : '<div class="page page-empty"></div>'}</section>`)
  }
  const author = book.author ? `文 / ${escapeHtml(book.author)}` : '文 / 小芽绘本工坊'
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(book.title)} · 小芽绘本</title>
<style>
  :root{--paper:${style.paper};--ink:${style.ink};--accent:${style.accent};}
  *{box-sizing:border-box}
  html,body{margin:0;background:#e9e1d1;color:var(--ink);font-family:"Kaiti SC","STKaiti","KaiTi","Noto Serif SC",serif}
  body{padding:28px 18px 80px}
  .book{max-width:1160px;margin:0 auto}
  .cover{position:relative;max-width:580px;margin:0 auto 34px;aspect-ratio:${pageRatio};overflow:hidden;border-radius:4px 14px 14px 4px;box-shadow:0 26px 60px #3b332629,0 4px 0 #cbbfa9;background:var(--paper)}
  .cover .art{position:absolute;inset:5% 5% 34%;overflow:hidden;border:1px solid color-mix(in srgb,var(--accent) 30%,transparent);background:var(--paper)}
  .cover .art img{width:100%;height:100%;object-fit:cover;display:block}
  .cover-copy{position:absolute;left:0;right:0;bottom:0;height:34%;padding:22px 34px 38px;background:var(--paper);display:flex;flex-direction:column;justify-content:flex-start}
  .kicker{font-family:system-ui,sans-serif;font-size:10px;letter-spacing:.28em;color:var(--accent);text-transform:uppercase}
  .cover h1{font-size:clamp(30px,5.2vw,42px);line-height:1.16;margin:8px 0 6px;letter-spacing:.06em;font-weight:600}
  .cover .sub{font-size:13px;line-height:1.65;margin:0;opacity:.72;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .cover .credit{position:absolute;bottom:13px;left:34px;right:34px;font-family:system-ui,sans-serif;font-size:10px;letter-spacing:.08em;color:#7d705d;display:flex;justify-content:space-between}
  .spread{display:grid;grid-template-columns:1fr 1fr;background:var(--paper);border-radius:6px;overflow:hidden;margin:0 0 26px;box-shadow:0 18px 44px #3b33261f;position:relative}
  .spread:after{content:"";position:absolute;left:50%;top:0;bottom:0;width:26px;transform:translateX(-50%);background:linear-gradient(90deg,transparent,#3c302012,transparent);pointer-events:none}
  .page{position:relative;aspect-ratio:${pageRatio};overflow:hidden;background:var(--paper)}
  .art{position:absolute;inset:0;background:var(--paper)}
  .art img{width:100%;height:100%;object-fit:cover;display:block}
  .art svg{width:100%;height:100%;display:block}
  .ai-placeholder{position:absolute;inset:8%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;border:1px dashed #cbbfa9;border-radius:10px;color:#8c7d66;text-align:center;background:#fbf6ea}
  .ai-placeholder b{font-family:system-ui,sans-serif;font-size:13px;letter-spacing:.04em}
  .ai-placeholder span{font-family:system-ui,sans-serif;font-size:10px;opacity:.8}
  .paper{position:absolute;left:0;right:0;bottom:0;min-height:29%;display:flex;align-items:flex-end;padding:70px 38px 30px;background:linear-gradient(180deg,transparent 0%,color-mix(in srgb,var(--paper) 92%,transparent) 26%,var(--paper) 60%);}
  .paper p{font-size:clamp(17px,2vw,23px);line-height:1.85;letter-spacing:.03em;margin:0;max-width:28em}
  .folio{position:absolute;right:30px;bottom:16px;font-family:system-ui,sans-serif;font-size:11px;opacity:.45}
  .page-empty{background:var(--paper)}
  .closing{max-width:580px;margin:40px auto;text-align:center;color:#6f6557;font-family:system-ui,sans-serif;font-size:12px;line-height:2;letter-spacing:.12em}
  .closing b{display:block;font-family:"Kaiti SC","STKaiti",serif;font-size:32px;color:var(--ink);letter-spacing:.3em;margin-bottom:10px}
  @media(max-width:720px){
    body{padding:16px 10px 48px}
    .spread{grid-template-columns:1fr;gap:0;background:transparent;box-shadow:none;border-radius:0}
    .spread:after{display:none}
    .page{margin-bottom:12px;border-radius:4px;box-shadow:0 12px 28px #3b33261c}
    .paper{padding:58px 24px 26px}
    .cover .art{inset:5% 5% 38%}
    .cover-copy{height:38%;padding:18px 22px 32px}
    .cover .credit{left:22px;right:22px}
  }
  @media print{
    @page{size:${bookSize.widthMm}mm ${bookSize.heightMm}mm;margin:0}
    body{background:#fff;padding:0}
    .book{max-width:none}
    .cover,.spread{max-width:none;margin:0;box-shadow:none;border-radius:0;break-after:page;page-break-after:always}
    .cover{height:${bookSize.heightMm}mm;aspect-ratio:auto}
    .spread{display:block}
    .spread:after{display:none}
    .page{aspect-ratio:auto;width:100%;height:${bookSize.heightMm}mm;break-after:page;page-break-after:always;box-shadow:none;margin:0}
    .page-empty{display:none}
    .paper{padding:60px 22mm 18mm}
    .paper p{font-size:15pt;line-height:1.85}
    .closing{display:none}
  }
</style>
</head>
<body>
<main class="book">
  <section class="cover">
    <div class="art">${coverArt}</div>
    <div class="cover-copy">
      <div class="kicker">小芽绘本工坊 · 原创图画书</div>
      <h1>${escapeHtml(book.title)}</h1>
      <p class="sub">${escapeHtml(book.subtitle || '')}</p>
    </div>
    <div class="credit"><span>${author}</span><span>${escapeHtml(book.age || '')} 岁 · ${escapeHtml(style.name)}</span></div>
  </section>
  ${spreads.join('\n')}
  <footer class="closing"><b>完</b>由小芽绘本工坊制作 · 每一个念头，都值得被装订成书</footer>
</main>
${options.autoPrint ? '<script>window.addEventListener("load",()=>{setTimeout(()=>window.print(),500)})</script>' : ''}
</body>
</html>`
}

export function downloadBlob(filename, content, type = 'text/plain;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}

function safeFilename(title) {
  return String(title || '我的绘本')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '')
    .slice(0, 40)
}

export function exportBookAsHTML(book) {
  downloadBlob(`${safeFilename(book.title)}-小芽绘本.html`, buildStandaloneHTML(book), 'text/html;charset=utf-8')
}

export function exportBookAsJSON(book) {
  downloadBlob(
    `${safeFilename(book.title)}-小芽绘本.json`,
    JSON.stringify({ format: 'sprout-storybook', version: 1, exportedAt: new Date().toISOString(), book }, null, 2),
    'application/json;charset=utf-8',
  )
}

export function exportBookAsPDF(book) {
  // 用页面内的隐藏 iframe 打印，避免 window.open 被弹窗拦截。
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:2px;height:2px;border:0;opacity:0;pointer-events:none;'
  document.body.appendChild(frame)

  const win = frame.contentWindow
  const doc = frame.contentDocument
  if (!win || !doc) {
    frame.remove()
    throw new Error('当前浏览器无法创建打印页面')
  }

  const cleanup = () => {
    window.setTimeout(() => frame.remove(), 800)
  }

  doc.open()
  doc.write(buildStandaloneHTML(book, { autoPrint: false }))
  doc.close()
  win.addEventListener('afterprint', cleanup, { once: true })

  // 等排版和图片就绪后再调起系统打印，不会经过 window.open。
  window.setTimeout(() => {
    try {
      win.focus()
      win.print()
    } catch {
      cleanup()
    }
  }, 320)

  // 兜底清理，避免某些浏览器不触发 afterprint。
  window.setTimeout(() => {
    if (frame.isConnected) frame.remove()
  }, 120000)

  return frame
}
