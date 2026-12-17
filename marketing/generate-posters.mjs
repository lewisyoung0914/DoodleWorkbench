import { mkdir, readFile, writeFile, access } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(here, 'posters')
const manifestPath = path.join(outDir, 'manifest.json')
const API = 'http://127.0.0.1:47831/api/image'

const specs = JSON.parse(await readFile(path.join(here, 'posters.json'), 'utf8'))
const args = process.argv.slice(2)
const force = args.includes('--force')
const selected = args.filter((arg) => !arg.startsWith('--'))
const todo = selected.length ? specs.filter((spec) => selected.includes(spec.id)) : specs
if (selected.length && todo.length !== selected.length) {
  const known = specs.map((spec) => spec.id).join(', ')
  throw new Error(`Unknown poster id in ${selected.join(', ')}. Known: ${known}`)
}

await mkdir(outDir, { recursive: true })

async function readManifest() {
  try {
    return JSON.parse(await readFile(manifestPath, 'utf8'))
  } catch {
    return {}
  }
}

const extFromMime = (mime) => {
  if (/jpeg|jpg/i.test(mime)) return 'jpg'
  if (/webp/i.test(mime)) return 'webp'
  return 'png'
}

const manifest = await readManifest()
for (const spec of todo) {
  const existing = manifest[spec.id]
  if (existing?.file && !force) {
    try {
      await access(path.join(outDir, existing.file))
      console.log(`[${spec.id}] exists: ${existing.file} (use --force to regenerate)`)
      continue
    } catch {}
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 240_000)
  const started = Date.now()
  try {
    console.log(`[${spec.id}] generating ${spec.size} with ${spec.model} ...`)
    const response = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        prompt: spec.prompt,
        negativePrompt: spec.negativePrompt,
        model: spec.model,
        size: spec.size,
      }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok || !data.ok || !data.dataUrl) {
      throw new Error(data.error || `image API returned ${response.status}`)
    }
    const mime = String(data.mime || 'image/png')
    const ext = extFromMime(mime)
    const filename = `${spec.id}.${ext}`
    const file = path.join(outDir, filename)
    const base64 = data.dataUrl.slice(data.dataUrl.indexOf(',') + 1)
    await writeFile(file, Buffer.from(base64, 'base64'))
    manifest[spec.id] = {
      id: spec.id,
      title: spec.title,
      style: spec.style,
      file: filename,
      model: data.model || spec.model,
      mime,
      width: data.width,
      height: data.height,
      bytes: data.bytes,
      generatedAt: new Date().toISOString(),
      prompt: spec.prompt,
    }
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2))
    const seconds = ((Date.now() - started) / 1000).toFixed(1)
    console.log(`[${spec.id}] saved ${filename} (${data.width}x${data.height}, ${data.bytes} bytes, ${seconds}s)`)
  } catch (error) {
    console.error(`[${spec.id}] FAILED: ${error?.name === 'AbortError' ? 'timed out' : error?.message || error}`)
    process.exitCode = 1
  } finally {
    clearTimeout(timer)
  }
}
