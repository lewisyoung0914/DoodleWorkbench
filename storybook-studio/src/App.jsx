import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { generateStory } from './lib/storyEngine.js'
import { enhanceStoryWithAI, fetchDSHModels } from './lib/ai.js'
import { hasHostBridge } from './lib/bridge.js'
import {
  isRemoteAIReady,
  fetchHostBooks,
  loadAISettings,
  loadBooks,
  saveAISettings,
  saveBooks,
  saveHostBooks,
  uniqueTitle,
} from './lib/storage.js'
import { exportBookAsHTML, exportBookAsJSON, exportBookAsPDF } from './lib/exportBook.js'
import { Home } from './components/Home.jsx'
import { Library } from './components/Library.jsx'
import { Studio } from './components/Studio.jsx'
import { BookViewer } from './components/BookViewer.jsx'
import { SettingsDialog } from './components/SettingsDialog.jsx'
import { Toast } from './components/Toast.jsx'
import { ConfirmDialog } from './components/Modal.jsx'
import { Icon, SproutMark } from './components/Icons.jsx'

const WAIT_MESSAGES = [
  '正在接住这个念头…',
  '给主角取一个软乎乎的名字…',
  '让麻烦小一点，让勇气大一点…',
  '在云朵后面藏一轮月亮…',
  '把故事轻轻装订起来…',
]

function CreationOverlay({ active, remote }) {
  const [messageIndex, setMessageIndex] = useState(0)
  useEffect(() => {
    if (!active) return undefined
    setMessageIndex(0)
    const timer = setInterval(() => setMessageIndex((index) => (index + 1) % WAIT_MESSAGES.length), 1500)
    return () => clearInterval(timer)
  }, [active])
  if (!active) return null
  return createPortal(
    <div className="creation-layer" role="status" aria-live="polite">
      <div className="creation-card">
        <div className="sprout-loader" aria-hidden="true">
          <span className="loader-stem" />
          <span className="loader-leaf leaf-left" />
          <span className="loader-leaf leaf-right" />
          <span className="loader-soil" />
          <i className="loader-spark s1">✦</i>
          <i className="loader-spark s2">✧</i>
          <i className="loader-spark s3">✦</i>
        </div>
        <span className="eyebrow">{remote ? 'AI 正在给故事浇水' : '小芽正在给故事浇水'}</span>
        <h2>{WAIT_MESSAGES[messageIndex]}</h2>
        <p>{remote ? '正在调用你配置的 AI 接口，失败会自动切回离线引擎。' : '离线引擎正在工作，不会把孩子的想法传到任何地方。'}</p>
        <div className="loader-progress"><span style={{ animationDuration: remote ? '45s' : '2.2s' }} /></div>
      </div>
    </div>,
    document.body,
  )
}

function AppNav({ view, bookCount, onHome, onLibrary, onNew, onSettings, engineLabel }) {
  return (
    <header className="app-nav">
      <button type="button" className="brand" onClick={onHome} aria-label="小芽绘本工坊首页">
        <span className="brand-mark"><SproutMark size={36} /></span>
        <span className="brand-type">
          <strong>小芽绘本工坊</strong>
          <small>SPROUT STORY STUDIO</small>
        </span>
      </button>
      <nav className="app-nav-links" aria-label="主导航">
        <button type="button" className={view === 'home' ? 'active' : ''} onClick={onHome}>创作台</button>
        <button type="button" className={view === 'library' ? 'active' : ''} onClick={onLibrary}>
          我的书架 <span className="nav-count">{bookCount}</span>
        </button>
      </nav>
      <div className="app-nav-right">
        <button type="button" className="engine-chip" onClick={onSettings} title={engineLabel}>
          <span className="engine-dot" />
          <span>{engineLabel}</span>
          <Icon name="gear" size={14} />
        </button>
        <button type="button" className="btn primary nav-new" onClick={onNew}>
          <Icon name="plus" size={16} /> 做一本新书
        </button>
      </div>
    </header>
  )
}

export default function App() {
  const [books, setBooks] = useState(loadBooks)
  const booksRef = useRef(books)
  booksRef.current = books
  const [backend, setBackend] = useState(null)
  const [view, setView] = useState('home')
  const [activeId, setActiveId] = useState(null)
  const [step, setStep] = useState(1)
  const [readerId, setReaderId] = useState(null)
  const [settings, setSettings] = useState(loadAISettings)

  useEffect(() => {
    if (window.parent === window) return undefined
    try {
      if (window.localStorage.getItem('sprout-storybook.ai.v1')) return undefined
    } catch {
      return undefined
    }
    let alive = true
    fetchDSHModels().then((catalog) => {
      if (!alive || !catalog.ok || !catalog.ready) return
      const route = catalog.default || catalog.models?.[0]
      if (!route?.provider || !route?.model) return
      const next = {
        ...loadAISettings(),
        mode: 'dsh',
        useRemote: true,
        provider: route.provider,
        model: route.model,
      }
      saveAISettings(next)
      setSettings(next)
    })
    return () => {
      alive = false
    }
  }, [])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [toast, setToast] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const activeBook = books.find((book) => book.id === activeId) || null
  const readerBook = books.find((book) => book.id === readerId) || null
  const remoteReady = isRemoteAIReady(settings)
  const engineLabel = remoteReady
    ? settings.mode === 'dsh'
      ? `DSH · ${settings.model}`
      : `AI 增强 · ${settings.model}`
    : '小芽离线引擎'

  useEffect(() => {
    if (view === 'studio' && !activeBook) setView('home')
  }, [view, activeBook])

  useEffect(() => {
    if (activeBook) document.title = `${activeBook.title} · 小芽绘本工坊`
    else document.title = '小芽绘本工坊'
  }, [activeBook])

  const closeToast = useCallback(() => setToast(null), [])
  const showToast = useCallback((message, tone = 'success', duration = 3600) => {
    setToast(typeof message === 'string' ? { message, tone, duration } : { ...message, duration: message.duration || duration })
  }, [])

  useEffect(() => {
    let alive = true
    fetchHostBooks().then(async (result) => {
      if (!alive) return
      if (!result.ok) {
        if (hasHostBridge()) {
          showToast(`读取磁盘作品库失败，已暂存浏览器：${result.error || '未知错误'}`, 'error', 5000)
        }
        setBackend('local')
        return
      }
      if (result.exists) {
        setBooks(result.books)
        setBackend('host')
        return
      }
      try {
        await saveHostBooks(booksRef.current)
        if (!alive) return
        setBackend('host')
      } catch (error) {
        if (!alive) return
        setBackend('local')
        showToast(`迁移作品到磁盘失败，暂存浏览器：${error.message || '未知错误'}`, 'error', 5000)
      }
    })
    return () => {
      alive = false
    }
  }, [showToast])

  useEffect(() => {
    if (backend === null) return undefined
    if (backend === 'local') {
      saveBooks(books)
      return undefined
    }
    const timer = setTimeout(() => {
      saveHostBooks(books).catch((error) => {
        showToast(`保存到磁盘失败：${error.message || '未知错误'}`, 'error', 5000)
      })
    }, 350)
    return () => clearTimeout(timer)
  }, [books, backend, showToast])

  function updateBook(bookId, patch) {
    setBooks((current) => current.map((book) => {
      if (book.id !== bookId) return book
      const next = typeof patch === 'function' ? patch(book) : { ...book, ...patch }
      return { ...next, updatedAt: new Date().toISOString() }
    }))
  }

  async function composeBook(input, existing = null) {
    const local = generateStory({
      ...input,
      pageCount: input?.pageCount ?? existing?.pages?.length,
    })
    let next = local
    let aiUsed = false
    if (remoteReady) {
      try {
        next = await enhanceStoryWithAI(local, input, settings)
        aiUsed = true
      } catch (error) {
        showToast(error.message || 'AI 写作没有成功，已用离线引擎完成', 'error')
      }
    }
    if (existing) {
      next = {
        ...next,
        id: existing.id,
        status: existing.status,
        createdAt: existing.createdAt,
        styleId: existing.styleId,
        author: input.childName || existing.author,
        isDemo: false,
      }
    } else {
      next.title = uniqueTitle(next.title, books)
    }
    return { book: next, aiUsed }
  }

  async function handleCreate(input) {
    if (creating) return
    setCreating(true)
    const started = Date.now()
    try {
      const { book, aiUsed } = await composeBook(input)
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, 950 - (Date.now() - started))))
      setBooks((current) => [book, ...current])
      setActiveId(book.id)
      setStep(2)
      setView('studio')
      showToast(aiUsed ? 'AI 把故事写好了，读一遍试试' : '故事发芽了，读一遍试试', 'success')
    } catch (error) {
      showToast(error.message || '故事没有长出来，请再试一次', 'error')
    } finally {
      setCreating(false)
    }
  }

  async function performRegenerate(book) {
    setCreating(true)
    setConfirm(null)
    try {
      const { book: fresh, aiUsed } = await composeBook({
        idea: book.idea,
        age: book.age,
        childName: book.author,
      }, book)
      updateBook(book.id, fresh)
      setStep(2)
      showToast(aiUsed ? 'AI 换了一个新的故事走向' : '换了一个新的故事走向', 'success')
    } catch (error) {
      showToast(error.message || '重写没有成功，请再试一次', 'error')
    } finally {
      setCreating(false)
    }
  }

  function openStudio(book, nextStep = 1) {
    setActiveId(book.id)
    setStep(nextStep)
    setView('studio')
    setReaderId(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openReader(book) {
    setReaderId(book.id)
  }

  function openNew() {
    setView('home')
    setActiveId(null)
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
  }

  function changeStatus(book, status) {
    updateBook(book.id, { status })
    if (status === 'published') showToast(`《${book.title}》已经放上书架`, 'success')
    else if (status === 'unpublished') showToast(`《${book.title}》已从书架下架`, 'info')
  }

  function handleExport(book, format) {
    try {
      if (format === 'pdf') {
        exportBookAsPDF(book)
        showToast('已打开打印窗口，选择“另存为 PDF”即可', 'info', 5000)
      } else if (format === 'html') {
        exportBookAsHTML(book)
        showToast('电子书已下载，双击文件就能读', 'success')
      } else {
        exportBookAsJSON(book)
        showToast('故事数据已备份', 'success')
      }
    } catch (error) {
      showToast(error.message || '导出没有成功', 'error')
    }
  }

  function requestDelete(book) {
    setConfirm({ type: 'delete', book })
  }

  function requestRegenerate(book) {
    setConfirm({ type: 'regenerate', book })
  }

  function handleDelete(book) {
    setBooks((current) => current.filter((item) => item.id !== book.id))
    if (activeId === book.id) {
      setActiveId(null)
      setView('home')
    }
    if (readerId === book.id) setReaderId(null)
    setConfirm(null)
    showToast(`《${book.title}》已删除`, 'info')
  }

  function saveSettings(next) {
    setSettings(next)
    saveAISettings(next)
  }

  const confirmCopy = useMemo(() => {
    if (!confirm) return null
    if (confirm.type === 'delete') {
      return {
        title: `删掉《${confirm.book.title}》？`,
        description: '文字、分镜和封面都会一起消失，删除后无法恢复。如果只是想暂时收起来，可以选择“下架”。',
        confirmLabel: '删除这本绘本',
        tone: 'danger',
        action: () => handleDelete(confirm.book),
      }
    }
    return {
      title: '换一个故事重来？',
      description: `现在这 ${confirm.book?.pages?.length || 0} 页文字和画面建议会被新的故事替换，已经选好的画风会保留。`,
      confirmLabel: '重新发芽',
      tone: 'primary',
      action: () => performRegenerate(confirm.book),
    }
  }, [confirm])

  return (
    <div className="app-shell">
      {view !== 'studio' ? (
        <AppNav
          view={view}
          bookCount={books.length}
          onHome={() => { setView('home'); setActiveId(null) }}
          onLibrary={() => { setView('library'); setActiveId(null) }}
          onNew={openNew}
          onSettings={() => setSettingsOpen(true)}
          engineLabel={engineLabel}
        />
      ) : null}

      {view === 'home' ? (
        <Home
          books={books}
          creating={creating}
          engineLabel={
            remoteReady
              ? settings.mode === 'dsh'
                ? `DSH · ${settings.model}`
                : `AI 增强 · ${settings.model}`
              : '小芽离线引擎 · 断网也能写'
          }
          onCreate={handleCreate}
          onRead={openReader}
          onOpenLibrary={() => setView('library')}
        />
      ) : null}

      {view === 'library' ? (
        <Library
          books={books}
          onRead={openReader}
          onEdit={(book) => openStudio(book, 2)}
          onStatusChange={changeStatus}
          onDelete={requestDelete}
          onExport={handleExport}
          onCreate={openNew}
        />
      ) : null}

      {view === 'studio' && activeBook ? (
        <Studio
          book={activeBook}
          step={step}
          onStep={setStep}
          onUpdate={(patch) => updateBook(activeBook.id, patch)}
          onBack={() => { setView('home'); setActiveId(null) }}
          onRead={() => openReader(activeBook)}
          onStatusChange={changeStatus}
          onDelete={requestDelete}
          onExport={handleExport}
          onOpenSettings={() => setSettingsOpen(true)}
          onRegenerate={() => requestRegenerate(activeBook)}
          onToast={showToast}
          engineLabel={engineLabel}
          aiReady={remoteReady}
        />
      ) : null}

      <BookViewer
        book={readerBook}
        open={Boolean(readerBook)}
        onClose={() => setReaderId(null)}
        onEdit={(book) => openStudio(book, 2)}
        onExport={handleExport}
        onToast={(payload) => showToast(payload)}
      />

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={saveSettings}
        onToast={showToast}
      />

      <ConfirmDialog
        open={Boolean(confirmCopy)}
        title={confirmCopy?.title}
        description={confirmCopy?.description}
        confirmLabel={confirmCopy?.confirmLabel}
        tone={confirmCopy?.tone}
        onConfirm={confirmCopy?.action}
        onClose={() => setConfirm(null)}
      />

      <CreationOverlay active={creating} remote={remoteReady} />
      <Toast toast={toast} onClose={closeToast} />
    </div>
  )
}
