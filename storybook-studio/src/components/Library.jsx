import { useMemo, useState } from 'react'
import { formatRelativeDate } from '../lib/format.js'
import { bookSizeStyle } from '../data/sizes.js'
import { CoverVisual } from './BookVisuals.jsx'
import { Icon } from './Icons.jsx'

const FILTERS = [
  { id: 'all', label: '全部' },
  { id: 'published', label: '已上架' },
  { id: 'draft', label: '草稿' },
  { id: 'unpublished', label: '已下架' },
]

const STATUS_LABEL = {
  published: '已上架',
  draft: '草稿',
  unpublished: '已下架',
}

export function Library({ books, onRead, onEdit, onStatusChange, onDelete, onExport, onCreate }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [menuId, setMenuId] = useState(null)

  const counts = useMemo(
    () => ({
      all: books.length,
      published: books.filter((book) => book.status === 'published').length,
      draft: books.filter((book) => book.status === 'draft').length,
      unpublished: books.filter((book) => book.status === 'unpublished').length,
    }),
    [books],
  )

  const visible = useMemo(() => {
    return [...books]
      .filter((book) => (filter === 'all' ? true : book.status === filter))
      .filter((book) => {
        if (!query.trim()) return true
        const q = query.trim().toLowerCase()
        return `${book.title} ${book.idea} ${book.author}`.toLowerCase().includes(q)
      })
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
  }, [books, filter, query])

  function run(action) {
    setMenuId(null)
    action()
  }

  return (
    <main className="library">
      <header className="library-head">
        <div>
          <span className="eyebrow">OUR LITTLE LIBRARY</span>
          <h1>我的书架</h1>
          <p>每一本都是孩子亲手做出来的。可以上架、下架、导出，也可以随时翻开重读。</p>
        </div>
        <span className="library-count"><strong>{books.length}</strong> 本小书 · {counts.published} 本在架上</span>
      </header>

      <div className="library-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="筛选绘本">
          {FILTERS.map((item) => (
            <button
              type="button"
              key={item.id}
              role="tab"
              aria-selected={filter === item.id}
              className={filter === item.id ? 'active' : ''}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
              <span>{counts[item.id]}</span>
            </button>
          ))}
        </div>
        <label className="search-field">
          <Icon name="search" size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="找一本书…"
            aria-label="搜索绘本"
          />
          {query ? (
            <button type="button" onClick={() => setQuery('')} aria-label="清空搜索"><Icon name="close" size={13} /></button>
          ) : null}
        </label>
      </div>

      {visible.length ? (
        <div className="shelf-grid">
          {visible.map((book, index) => (
            <article className={`shelf-card ${menuId === book.id ? 'menu-open' : ''}`} key={book.id} style={{ '--i': index }}>
              <div className="shelf-cover-wrap" style={bookSizeStyle(book.size)}>
                <button type="button" className="shelf-cover" onClick={() => onRead(book)} aria-label={`阅读《${book.title}》`}>
                  <CoverVisual book={book} compact />
                </button>
                <span className={`status-pill ${book.status}`}>{STATUS_LABEL[book.status] || '草稿'}</span>
                {book.isDemo ? <span className="demo-pill">示例</span> : null}
                <button
                  type="button"
                  className="shelf-menu-button"
                  aria-label="更多操作"
                  aria-expanded={menuId === book.id}
                  onClick={() => setMenuId(menuId === book.id ? null : book.id)}
                >
                  <Icon name="more" size={18} />
                </button>
                {menuId === book.id ? (
                  <div className="shelf-menu" role="menu">
                    <button type="button" role="menuitem" onClick={() => run(() => onRead(book))}>
                      <Icon name="book" size={15} /> 翻开阅读
                    </button>
                    <button type="button" role="menuitem" onClick={() => run(() => onEdit(book))}>
                      <Icon name="edit" size={15} /> 继续编辑
                    </button>
                    <div className="menu-divider" />
                    <button type="button" role="menuitem" onClick={() => run(() => onExport(book, 'pdf'))}>
                      <Icon name="print" size={15} /> 导出 PDF
                    </button>
                    <button type="button" role="menuitem" onClick={() => run(() => onExport(book, 'html'))}>
                      <Icon name="download" size={15} /> 导出电子书
                    </button>
                    <button type="button" role="menuitem" onClick={() => run(() => onExport(book, 'json'))}>
                      <Icon name="download" size={15} /> 备份数据
                    </button>
                    <div className="menu-divider" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => run(() => onStatusChange(book, book.status === 'published' ? 'unpublished' : 'published'))}
                    >
                      <Icon name={book.status === 'published' ? 'lock' : 'globe'} size={15} />
                      {book.status === 'published' ? '下架这本书' : '放上书架'}
                    </button>
                    <button type="button" role="menuitem" className="danger-item" onClick={() => run(() => onDelete(book))}>
                      <Icon name="trash" size={15} /> 删除
                    </button>
                  </div>
                ) : null}
              </div>
              <div className="shelf-info">
                <h3 title={book.title}>{book.title}</h3>
                <p>{book.subtitle}</p>
                <div className="shelf-meta">
                  <span>{book.pages.length} 页</span>
                  <span>{book.age} 岁</span>
                  <span>{formatRelativeDate(book.updatedAt)}</span>
                </div>
                <div className="shelf-actions">
                  <button type="button" className="text-button" onClick={() => onRead(book)}>
                    <Icon name="eye" size={14} /> 翻开
                  </button>
                  <button type="button" className="text-button" onClick={() => onEdit(book)}>
                    <Icon name="edit" size={14} /> 编辑
                  </button>
                </div>
              </div>
            </article>
          ))}
          {filter === 'all' && !query ? (
            <>
              <button type="button" className="shelf-add-card" onClick={onCreate}>
                <span className="shelf-add-icon"><Icon name="plus" size={26} /></span>
                <strong>再做一本</strong>
                <small>从孩子的一句话开始</small>
              </button>
              {visible.length < 3 ? (
                <div className="shelf-tip-card">
                  <span className="shelf-tip-mark">“</span>
                  <p>书架上不需要很多书，<br />只需要一本孩子愿意一读再读的。</p>
                  <span className="shelf-tip-sign">小芽的话</span>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      ) : (
        <div className="library-empty">
          <span className="empty-illustration"><Icon name={query ? 'search' : 'book'} size={42} /></span>
          <h2>{query ? '没有找到这本书' : filter === 'all' ? '书架还空着' : '这个分类里还没有书'}</h2>
          <p>{query ? '换个关键词试试，或者去做一本新的。' : '从一句天马行空的话开始，第一本小书很快就能出现在这里。'}</p>
          <button type="button" className="btn primary" onClick={onCreate}>
            <Icon name="plus" size={16} /> 做一本新书
          </button>
        </div>
      )}

      {menuId ? <button type="button" className="menu-backdrop" aria-label="关闭菜单" onClick={() => setMenuId(null)} /> : null}
    </main>
  )
}
