import { useRef, useState } from 'react'
import { IDEA_EXAMPLES } from '../lib/storyEngine.js'
import { ageProfile } from '../data/ages.js'
import { bookSizeStyle } from '../data/sizes.js'
import { CoverVisual } from './BookVisuals.jsx'
import { Icon } from './Icons.jsx'

const AGE_OPTIONS = [
  { value: '3-5', label: '3–5 岁', hint: '短句子，多重复' },
  { value: '5-7', label: '5–7 岁', hint: '完整小故事' },
  { value: '7-10', label: '7–10 岁', hint: '多一点冒险' },
]

const PAGE_COUNTS = [6, 7, 8, 9, 10, 11, 12]

const STEPS = [
  { icon: 'sparkles', label: '接住灵感', copy: '一句话就够' },
  { icon: 'book', label: '长出故事', copy: '6–12 页小故事' },
  { icon: 'image', label: '挑一种画风', copy: '十二种绘本气质' },
  { icon: 'edit', label: '排好分镜', copy: '每页都能改' },
  { icon: 'heart', label: '装订成书', copy: '翻页、朗读、导出' },
]

export function Home({ books, creating, engineLabel, onCreate, onRead, onOpenLibrary }) {
  const [idea, setIdea] = useState('')
  const [childName, setChildName] = useState('')
  const [age, setAge] = useState('5-7')
  const [pageCount, setPageCount] = useState(ageProfile('5-7').defaultPages)
  const [touched, setTouched] = useState(false)
  const textareaRef = useRef(null)

  const recent = [...books].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 3)
  const featured = [...books].sort((a, b) => (b.status === 'published' ? 1 : 0) - (a.status === 'published' ? 1 : 0)).slice(0, 3)

  function submit(event) {
    event?.preventDefault()
    setTouched(true)
    if (!idea.trim() || creating) {
      textareaRef.current?.focus()
      return
    }
    onCreate({ idea: idea.trim(), childName: childName.trim(), age, pageCount: Number(pageCount) })
  }

  function chooseAge(value) {
    setAge(value)
    setPageCount(ageProfile(value).defaultPages)
  }

  function pickExample(example) {
    setIdea(example)
    setTouched(false)
    requestAnimationFrame(() => textareaRef.current?.focus())
  }

  function rollIdea() {
    const next = IDEA_EXAMPLES[Math.floor(Math.random() * IDEA_EXAMPLES.length)]
    pickExample(next)
  }

  return (
    <main className="home">
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-eyebrow">
            <span className="eyebrow-dot" />
            给每个小念头，一本书的时间
          </div>
          <h1>
            把孩子的<span className="marker">奇思妙想</span>
            <br />
            装订成一本真正的书
          </h1>
          <p className="hero-lede">
            说出一个念头，小芽会陪你把故事长出来。挑画风、排分镜，最后像翻开一本真正的图画书那样，一页一页读给孩子听。
          </p>

          <form className={`idea-card ${touched && !idea.trim() ? 'has-error' : ''}`} onSubmit={submit}>
            <div className="idea-card-head">
              <span className="idea-label"><Icon name="sparkles" size={15} /> 今天，脑子里住着什么？</span>
              <button type="button" className="dice-button" onClick={rollIdea} title="给我一个灵感">
                <Icon name="refresh" size={14} /> 换一个
              </button>
            </div>
            <textarea
              ref={textareaRef}
              value={idea}
              onChange={(event) => {
                setIdea(event.target.value)
                setTouched(false)
              }}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') submit(event)
              }}
              placeholder="例如：一只怕黑的小恐龙，想在今晚找到自己的勇气……"
              rows={3}
              maxLength={160}
              aria-label="故事灵感"
            />
            <div className="example-row">
              {IDEA_EXAMPLES.slice(0, 3).map((example) => (
                <button type="button" className="example-chip" key={example} onClick={() => pickExample(example)}>
                  {example.length > 17 ? `${example.slice(0, 17)}…` : example}
                </button>
              ))}
            </div>
            <div className="idea-controls">
              <label className="inline-field name-field">
                <span>小作者</span>
                <input
                  value={childName}
                  onChange={(event) => setChildName(event.target.value)}
                  placeholder="可不填"
                  maxLength={12}
                />
              </label>
              <div className="age-picker" role="group" aria-label="孩子年龄">
                <span>年龄</span>
                {AGE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={age === option.value ? 'active' : ''}
                    onClick={() => chooseAge(option.value)}
                    title={option.hint}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <label className="page-picker">
                <span>页数</span>
                <select
                  value={pageCount}
                  onChange={(event) => setPageCount(Number(event.target.value))}
                  aria-label="故事页数"
                >
                  {PAGE_COUNTS.map((count) => (
                    <option value={count} key={count}>{count} 页</option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn primary create-button" disabled={creating}>
                {creating ? <span className="mini-spinner light" /> : <Icon name="sparkles" size={17} />}
                {creating ? '正在发芽…' : '让小芽发芽'}
              </button>
            </div>
            <div className="idea-footnote">
              <span><Icon name="leaf" size={13} /> {engineLabel}</span>
              <span className="age-note">
                {ageProfile(age).label} · {pageCount} 页 · 每页 ≤{ageProfile(age).maxChars} 字
              </span>
              <span className={touched && !idea.trim() ? 'error-text' : ''}>
                {touched && !idea.trim() ? '先写下一句话吧' : 'Ctrl / ⌘ + Enter 开始'}
              </span>
            </div>
          </form>
        </div>

        <div className="hero-visual" aria-label="绘本封面展示">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-spark spark-a">✦</div>
          <div className="hero-spark spark-b">✧</div>
          <div className="hero-spark spark-c">✦</div>
          <div className="cover-stack">
            {featured.map((book, index) => (
              <button
                type="button"
                className={`stack-cover stack-${index + 1}`}
                key={book.id}
                style={bookSizeStyle(book.size)}
                onClick={() => onRead(book)}
                aria-label={`阅读《${book.title}》`}
              >
                <CoverVisual book={book} compact />
              </button>
            ))}
            {featured.length === 0 ? (
              <div className="empty-cover-placeholder">
                <Icon name="book" size={44} />
                <span>你的第一本书，会出现在这里</span>
              </div>
            ) : null}
          </div>
          <div className="hero-note note-top">
            <span className="note-icon"><Icon name="image" size={16} /></span>
            <span><strong>插画自己长出来</strong><small>角色和颜色始终一致</small></span>
          </div>
          <div className="hero-note note-bottom">
            <span className="note-icon coral"><Icon name="speaker" size={16} /></span>
            <span><strong>可以读给孩子听</strong><small>翻一页，念一页</small></span>
          </div>
          <div className="hero-stamp">
            <span>{String(books.length).padStart(2, '0')}</span>
            本小书
          </div>
        </div>
      </section>

      <section className="home-strip" aria-label="创作流程">
        {STEPS.map((step, index) => (
          <div className="strip-step" key={step.label}>
            <span className="strip-number">0{index + 1}</span>
            <span className="strip-icon"><Icon name={step.icon} size={17} /></span>
            <span className="strip-copy"><strong>{step.label}</strong><small>{step.copy}</small></span>
            {index < STEPS.length - 1 ? <span className="strip-line" /> : null}
          </div>
        ))}
      </section>

      <section className="recent-section">
        <div className="section-head">
          <div>
            <span className="eyebrow">OUR LITTLE LIBRARY</span>
            <h2>最近装订的小书</h2>
          </div>
          <button type="button" className="text-button" onClick={onOpenLibrary}>
            逛逛书架 <Icon name="arrowRight" size={15} />
          </button>
        </div>
        {recent.length ? (
          <div className="recent-grid">
            {recent.map((book) => (
              <button type="button" className="recent-card" key={book.id} onClick={() => onRead(book)}>
                <div className="recent-cover" style={bookSizeStyle(book.size)}><CoverVisual book={book} compact /></div>
                <span className="recent-meta">
                  <span className="recent-title">{book.title}</span>
                  <span className="recent-sub">{book.pages.length} 页 · {book.age} 岁</span>
                </span>
                <span className={`status-pill ${book.status}`}>
                  {book.status === 'published' ? '书架上' : book.status === 'unpublished' ? '已下架' : '草稿'}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="recent-empty">
            <p>书架还空着。写下第一句话，就会有一本小书在这里等你。</p>
          </div>
        )}
      </section>

      <section className="home-quote">
        <span className="quote-mark">“</span>
        <p>孩子不需要学会所有道理，<br />他只需要知道，自己的想象值得被认真对待。</p>
        <span className="quote-by">—— 小芽绘本工坊</span>
      </section>

    </main>
  )
}
