const DEFAULT_BASE = 'https://token-plan.cn-beijing.maas.aliyuncs.com'
const DEFAULT_MODEL = 'qwen-image-3.0-pro'

export const IMAGE_MODELS = [
  {
    id: 'qwen-image-3.0-pro',
    name: 'Qwen-Image 3.0 Pro',
    note: '绘画感更强，适合水彩、纸张质感',
  },
  {
    id: 'wan2.7-image',
    name: 'Wan 2.7 Image',
    note: '线条更清楚，适合彩铅、儿童插画',
  },
]

function imageBase() {
  return (process.env.SPROUT_IMAGE_BASE_URL || DEFAULT_BASE).replace(/\/+$/, '')
}

function service(ctx, name) {
  try {
    return ctx.get?.(name) ?? null
  } catch {
    return null
  }
}

async function bailianKey(ctx) {
  const credentials = service(ctx, 'credentials')
  if (!credentials) throw new Error('DSH 还没有提供凭据服务')
  const resolved = await credentials.resolve('BAILIAN_API_KEY')
  if (!resolved?.value) throw new Error('DSH 没有配置 BAILIAN_API_KEY，无法生成 AI 插画')
  return resolved.value
}

export async function imageCapability(ctx) {
  const credentials = service(ctx, 'credentials')
  let configured = false
  try {
    configured = Boolean((await credentials?.describe('BAILIAN_API_KEY'))?.configured)
  } catch {
    configured = false
  }
  return {
    ok: true,
    ready: configured,
    provider: 'bailian',
    baseUrl: imageBase(),
    models: IMAGE_MODELS,
    defaultModel: DEFAULT_MODEL,
    error: configured ? null : 'DSH 没有配置 BAILIAN_API_KEY',
  }
}

function sizeOf(value) {
  const match = String(value || '').match(/^(\d{3,4})[x*](\d{3,4})$/)
  if (!match) return { width: 1024, height: 1280 }
  return {
    width: Math.max(512, Math.min(2048, Number(match[1]))),
    height: Math.max(512, Math.min(2048, Number(match[2]))),
  }
}

export async function generateImage(ctx, request = {}) {
  const prompt = String(request.prompt || '').trim()
  if (!prompt) throw new Error('缺少画面提示词')
  if (prompt.length > 4000) throw new Error('画面提示词过长')
  const model = IMAGE_MODELS.some((item) => item.id === request.model)
    ? request.model
    : DEFAULT_MODEL
  const { width, height } = sizeOf(request.size || `${request.width || 1024}x${request.height || 1280}`)
  const negativePrompt = String(request.negativePrompt || '').slice(0, 500)
  const referenceImage = String(request.referenceImage || '')
  if (referenceImage && !/^data:image\/(?:png|jpe?g|webp);base64,/i.test(referenceImage)) {
    throw new Error('主角参考图格式不正确')
  }
  const key = await bailianKey(ctx)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 180_000)
  try {
    const response = await fetch(
      `${imageBase()}/api/v1/services/aigc/multimodal-generation/generation`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          input: {
            messages: [{
              role: 'user',
              content: [
                ...(referenceImage ? [{ image: referenceImage }] : []),
                { text: prompt },
              ],
            }],
          },
          parameters: {
            size: `${width}*${height}`,
            n: 1,
            watermark: false,
            prompt_extend: false,
            ...(negativePrompt ? { negative_prompt: negativePrompt } : {}),
            ...(Number.isInteger(request.seed) ? { seed: request.seed } : {}),
          },
        }),
        signal: controller.signal,
      },
    )
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(data?.message || data?.error?.message || `百炼返回 ${response.status}`)
    }
    const content = data?.output?.choices?.[0]?.message?.content
    const remoteUrl = Array.isArray(content)
      ? content.find((part) => part?.image)?.image
      : null
    if (!remoteUrl) throw new Error('百炼没有返回图片地址')

    const imageResponse = await fetch(remoteUrl, { signal: controller.signal })
    if (!imageResponse.ok) throw new Error(`图片下载失败 ${imageResponse.status}`)
    const mime = imageResponse.headers.get('content-type') || 'image/png'
    const bytes = Buffer.from(await imageResponse.arrayBuffer())
    if (bytes.length > 12 * 1024 * 1024) throw new Error('生成的图片超过 12MB')
    return {
      ok: true,
      model,
      provider: 'bailian',
      width,
      height,
      mime,
      bytes: bytes.length,
      imageUrl: remoteUrl,
      dataUrl: `data:${mime};base64,${bytes.toString('base64')}`,
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('AI 画图超时了，请稍后重试')
    throw error
  } finally {
    clearTimeout(timer)
  }
}
