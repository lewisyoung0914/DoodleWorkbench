import { useEffect, useMemo, useState } from 'react'
import { isRemoteAIReady, normalizeAISettings } from '../lib/storage.js'
import { fetchDSHModels, testAIConnection } from '../lib/ai.js'
import { Icon } from './Icons.jsx'
import { Modal } from './Modal.jsx'

export function SettingsDialog({ open, onClose, settings, onSave, onToast }) {
  const [draft, setDraft] = useState(() => normalizeAISettings(settings))
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [error, setError] = useState('')
  const [catalog, setCatalog] = useState({ loading: true, ready: false, error: '', default: null })
  const [models, setModels] = useState([])
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!open) return undefined
    let alive = true
    setDraft(normalizeAISettings(settings))
    setTestResult(null)
    setError('')
    setCatalog({ loading: true, ready: false, error: '', default: null })
    setModels([])
    fetchDSHModels().then((data) => {
      if (!alive) return
      const list = Array.isArray(data.models) ? data.models : []
      setModels(list)
      setCatalog({
        loading: false,
        ready: Boolean(data.ok && data.ready && list.length),
        error: data.error || (data.ready ? '' : 'DSH 当前没有可用模型'),
        default: data.default || null,
      })
      setDraft((current) => {
        if (current.mode !== 'dsh') return current
        if (current.provider && current.model) return current
        const fallback = data.default || list[0]
        return fallback
          ? { ...current, provider: fallback.provider, model: fallback.model }
          : current
      })
    })
    return () => {
      alive = false
    }
  }, [open, settings, reloadKey])

  const update = (patch) => {
    setDraft((current) => ({ ...current, ...patch }))
    setTestResult(null)
    setError('')
  }

  const setMode = (mode) => {
    setDraft((current) => {
      const next = { ...current, mode, useRemote: mode !== 'local' }
      if (mode === 'dsh' && (!next.provider || !next.model)) {
        const fallback = catalog.default || models[0]
        if (fallback) {
          next.provider = fallback.provider
          next.model = fallback.model
        }
      }
      return next
    })
    setTestResult(null)
    setError('')
  }

  const modelGroups = useMemo(() => {
    const groups = new Map()
    models.forEach((item) => {
      const key = item.providerName || item.provider
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(item)
    })
    return [...groups.entries()]
  }, [models])

  const selectedModel = `${draft.provider || ''}::${draft.model || ''}`
  const active = draft.mode !== 'local'

  async function handleTest() {
    if (!isRemoteAIReady({ ...draft, useRemote: active })) {
      setError(
        draft.mode === 'dsh'
          ? '请选择一个 DSH 模型'
          : '请先填写接口地址、密钥和模型名',
      )
      return
    }
    setTesting(true)
    setTestResult(null)
    setError('')
    try {
      const reply = await testAIConnection({ ...draft, useRemote: active })
      setTestResult({ ok: true, message: reply || '连接成功' })
    } catch (err) {
      setTestResult({ ok: false, message: err.message || '连接失败' })
    } finally {
      setTesting(false)
    }
  }

  function handleSave() {
    if (active && !isRemoteAIReady({ ...draft, useRemote: true })) {
      setError(
        draft.mode === 'dsh'
          ? '使用 DSH 模型前，请先选择一个模型'
          : '开启 AI 增强前，请补全接口地址、密钥和模型名',
      )
      return
    }
    onSave(normalizeAISettings(draft))
    const message =
      draft.mode === 'dsh'
        ? '已切换到 DSH 当前模型'
        : draft.mode === 'openai'
          ? 'AI 增强已开启'
          : '已切换到离线灵感引擎'
    onToast?.({ message, tone: 'success' })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="创作引擎"
      title="让故事再飞一会儿"
      size="md"
      footer={
        <>
          <span className="privacy-note">
            <Icon name="lock" size={14} />
            {draft.mode === 'dsh'
              ? '由 DSH Host 代发请求，不在浏览器保存密钥'
              : draft.mode === 'openai'
                ? '密钥只保存在这台电脑的浏览器里'
                : '故事只留在这台电脑上'}
          </span>
          <button type="button" className="btn primary" onClick={handleSave}>保存设置</button>
        </>
      }
    >
      <div className="settings-intro">
        <p>小芽自带离线故事引擎，断网也能写故事。也可以直接使用 DSH 当前模型，或接入任意 OpenAI 兼容接口。</p>
      </div>

      <div className="engine-switch" role="radiogroup" aria-label="故事引擎">
        <button
          type="button"
          role="radio"
          aria-checked={draft.mode === 'local'}
          className={`engine-option ${draft.mode === 'local' ? 'selected' : ''}`}
          onClick={() => setMode('local')}
        >
          <span className="engine-icon local"><Icon name="leaf" size={22} /></span>
          <span>
            <strong>小芽离线引擎</strong>
            <small>即刻生成 · 不联网 · 随时可用</small>
          </span>
          {draft.mode === 'local' ? <Icon name="check" size={17} className="engine-check" /> : null}
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={draft.mode === 'dsh'}
          className={`engine-option ${draft.mode === 'dsh' ? 'selected' : ''}`}
          disabled={!catalog.loading && !catalog.ready}
          onClick={() => setMode('dsh')}
        >
          <span className="engine-icon dsh"><Icon name="leaf" size={22} /></span>
          <span>
            <strong>DSH 当前模型</strong>
            <small>
              {catalog.loading
                ? '正在读取模型目录…'
                : catalog.ready
                  ? `与 DSH 一致 · ${models.length} 个可用模型`
                  : '当前不可用，可改用离线引擎'}
            </small>
          </span>
          {draft.mode === 'dsh' ? <Icon name="check" size={17} className="engine-check" /> : null}
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={draft.mode === 'openai'}
          className={`engine-option ${draft.mode === 'openai' ? 'selected' : ''}`}
          onClick={() => setMode('openai')}
        >
          <span className="engine-icon remote"><Icon name="wand" size={22} /></span>
          <span>
            <strong>自定义接口</strong>
            <small>OpenAI 兼容 · 自带密钥</small>
          </span>
          {draft.mode === 'openai' ? <Icon name="check" size={17} className="engine-check" /> : null}
        </button>
      </div>

      {draft.mode === 'dsh' ? (
        <div className="ai-form">
          <label className="field">
            <span>DSH 模型</span>
            <select
              value={selectedModel}
              onChange={(event) => {
                const [provider, model] = event.target.value.split('::')
                update({ provider, model })
              }}
              disabled={catalog.loading || !models.length}
            >
              {catalog.loading ? <option value="::">正在读取…</option> : null}
              {!catalog.loading && !models.length ? <option value="::">当前没有可用模型</option> : null}
              {modelGroups.map(([providerName, rows]) => (
                <optgroup key={providerName} label={providerName}>
                  {rows.map((item) => (
                    <option key={`${item.provider}::${item.model}`} value={`${item.provider}::${item.model}`}>
                      {item.label}
                      {catalog.default?.provider === item.provider && catalog.default?.model === item.model ? '（DSH 默认）' : ''}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <p className="field-help">
            模型列表直接来自 DSH 的模型目录，和聊天输入框使用同一套 provider 与模型；请求由 Host 转发，不需要 API Key。
          </p>
          {catalog.error ? (
            <div className="catalog-warning">
              <span>{catalog.error}</span>
              <button type="button" className="btn ghost small" onClick={() => setReloadKey((value) => value + 1)}>
                重试
              </button>
            </div>
          ) : null}
        </div>
      ) : draft.mode === 'openai' ? (
        <div className="ai-form">
          <label className="field">
            <span>接口地址</span>
            <input
              type="url"
              value={draft.baseUrl}
              onChange={(event) => update({ baseUrl: event.target.value })}
              placeholder="https://api.openai.com/v1"
              spellCheck="false"
            />
          </label>
          <div className="field-row">
            <label className="field">
              <span>模型名</span>
              <input
                type="text"
                value={draft.model}
                onChange={(event) => update({ model: event.target.value })}
                placeholder="gpt-4o-mini"
                spellCheck="false"
              />
            </label>
            <label className="field">
              <span>API Key</span>
              <input
                type="password"
                value={draft.apiKey}
                onChange={(event) => update({ apiKey: event.target.value })}
                placeholder="sk-..."
                spellCheck="false"
                autoComplete="off"
              />
            </label>
          </div>
          <p className="field-help">
            接口需支持 <code>POST /chat/completions</code>。浏览器直连若遇到跨域限制，可改用本地代理地址。生成失败会自动回退到离线引擎。
          </p>
        </div>
      ) : (
        <div className="local-note">
          <Icon name="leaf" size={18} />
          <div>
            <strong>离线引擎不会上传任何内容</strong>
            <p>它用内置的故事线和程序化插画完成整本书，断网也能用。</p>
          </div>
        </div>
      )}

      {active ? (
        <div className="ai-test-row">
          <button type="button" className="btn ghost small" onClick={handleTest} disabled={testing}>
            {testing ? <span className="mini-spinner" /> : <Icon name="sparkles" size={15} />}
            {testing ? '正在连接…' : '测试连接'}
          </button>
          {testResult ? (
            <span className={`test-result ${testResult.ok ? 'ok' : 'bad'}`}>
              <Icon name={testResult.ok ? 'check' : 'close'} size={13} />
              {testResult.message}
            </span>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="form-error">{error}</p> : null}
    </Modal>
  )
}
