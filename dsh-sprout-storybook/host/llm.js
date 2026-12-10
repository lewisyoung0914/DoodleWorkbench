import { randomUUID } from 'node:crypto'

const SESSION_ID = `dsh-sprout-storybook-${randomUUID()}`

function service(ctx, name) {
  try {
    return ctx.get?.(name) ?? null
  } catch {
    return null
  }
}

export function currentRoute(ctx) {
  try {
    const selection = service(ctx, 'agentDefaultModel')?.currentSelection?.()
    if (!selection?.provider || !selection?.model) return null
    return {
      provider: selection.provider,
      model: selection.model,
      ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
    }
  } catch {
    return null
  }
}

export async function llmCatalog(ctx) {
  const llm = service(ctx, 'llm')
  const route = currentRoute(ctx)
  const models = []
  const seen = new Set()
  if (llm && typeof llm.listProviders === 'function') {
    let providers = []
    try {
      providers = await llm.listProviders()
    } catch {
      providers = []
    }
    for (const provider of Array.isArray(providers) ? providers : []) {
      let rows = []
      try {
        rows = await llm.listModels(provider.id)
      } catch {
        rows = []
      }
      for (const row of Array.isArray(rows) ? rows : []) {
        if (/video|image|embed|rerank|tts|asr/i.test(String(row.id || ''))) continue
        const key = `${provider.id}::${row.id}`
        if (seen.has(key)) continue
        seen.add(key)
        models.push({
          provider: provider.id,
          providerName: provider.name ?? provider.id,
          model: row.id,
          label: row.name ?? row.id,
          description: row.description ?? null,
        })
      }
    }
  }
  return {
    ok: true,
    ready: Boolean(llm) && Boolean(route),
    default: route,
    models,
  }
}

export async function callModel(ctx, { system, user, maxTokens = 2600, provider, model } = {}) {
  const llm = service(ctx, 'llm')
  const fallback = currentRoute(ctx)
  const route = provider && model ? { provider, model } : fallback
  if (!llm) throw new Error('当前 DSH 没有可用的模型服务')
  if (!route) throw new Error('当前 DSH 没有默认模型')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 90_000)
  try {
    const call = await llm.prepareCall(
      { provider: route.provider, model: route.model, maxTokens },
      controller.signal,
      (controls, selectedModel) => {
        const effort = selectedModel?.reasoning?.efforts?.[0]?.id
        return effort === undefined ? controls : { ...controls, reasoningEffort: effort }
      },
    )
    let text = ''
    let finishKind = null
    for await (const chunk of call.stream({
      ...call.config,
      system,
      messages: [
        {
          role: 'user',
          content: [{ type: 'text', text: user }],
          source: { kind: 'dsh-sprout-storybook' },
        },
      ],
      sessionId: SESSION_ID,
      signal: controller.signal,
    })) {
      if (chunk.type === 'text-delta') {
        text += chunk.text
      } else if (chunk.type === 'finish') {
        finishKind = chunk.reason?.kind ?? null
        if (finishKind === 'error' || finishKind === 'aborted') {
          throw new Error(chunk.reason?.failure?.message || 'DSH 模型调用失败')
        }
      }
    }
    if (!text.trim()) {
      throw new Error(finishKind === 'max-tokens' ? '模型输出被 max-tokens 截断' : '模型没有返回文本')
    }
    return { text, model: route.model, provider: route.provider }
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('DSH 模型调用超时')
    throw error
  } finally {
    clearTimeout(timer)
  }
}
