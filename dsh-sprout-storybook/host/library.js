import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

export const LIBRARY_VERSION = 1

export function libraryDir() {
  if (process.env.SPROUT_LIBRARY_DIR) return process.env.SPROUT_LIBRARY_DIR
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(home, 'storages', 'sprout-storybook')
}

export function libraryPath() {
  return path.join(libraryDir(), 'library.json')
}

function invalid(message, status, extra = {}) {
  return Object.assign(new Error(message), { status }, extra)
}

function validateBooks(books, status = 400) {
  if (!Array.isArray(books)) throw invalid('作品库数据格式不正确', status)
  for (const book of books) {
    if (!book || typeof book !== 'object') throw invalid('作品库数据格式不正确', status)
    if (typeof book.id !== 'string' || !book.id.trim()) throw invalid('作品库数据格式不正确', status)
    if (!Array.isArray(book.pages)) throw invalid('作品库数据格式不正确', status)
  }
}

function revisionOf(raw) {
  return createHash('sha256').update(raw).digest('hex')
}

function parseLibrary(raw) {
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    throw invalid('作品库文件已损坏：不是有效的 JSON', 500)
  }
  if (!data || typeof data !== 'object' || data.version !== LIBRARY_VERSION) {
    throw invalid('作品库文件版本不受支持或已损坏', 500)
  }
  if (!Array.isArray(data.books)) {
    throw invalid('作品库文件已损坏：缺少 books 数组', 500)
  }
  try {
    validateBooks(data.books, 500)
  } catch {
    throw invalid('作品库文件已损坏：书稿数据格式不正确', 500)
  }
  return data.books
}

async function readCurrent() {
  let raw
  try {
    raw = await readFile(libraryPath(), 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return { exists: false, books: [], revision: null }
    throw invalid(`读取作品库失败：${error?.message || error}`, 500)
  }
  const books = parseLibrary(raw)
  return { exists: true, books, revision: revisionOf(raw) }
}

export async function loadLibrary() {
  return readCurrent()
}

let writeChain = Promise.resolve()

async function writeAtomic(payload) {
  const target = libraryPath()
  const temp = `${target}.${process.pid}.${randomUUID()}.tmp`
  try {
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(temp, payload, 'utf8')
    await rename(temp, target)
  } catch (error) {
    await unlink(temp).catch(() => {})
    throw invalid(`保存作品库失败：${error?.message || error}`, 500)
  }
}

/**
 * 保存整个作品库。baseRevision 必须等于当前磁盘内容的 revision 才会写入；
 * 文件不存在时只接受 baseRevision === null（并发首次打开的原子创建）。
 * 冲突时抛 status 409 + conflict + remote（当前磁盘书稿与 revision）。
 */
export async function saveLibrary(books, { baseRevision = null } = {}) {
  validateBooks(books)
  const task = writeChain.catch(() => {}).then(async () => {
    const current = await readCurrent()
    const matches = current.exists ? baseRevision === current.revision : baseRevision === null
    if (!matches) {
      throw invalid('作品库已在别处更新', 409, {
        conflict: true,
        remote: {
          exists: current.exists,
          books: current.books,
          revision: current.revision,
        },
      })
    }
    const payload = JSON.stringify({
      version: LIBRARY_VERSION,
      updatedAt: new Date().toISOString(),
      books,
    })
    await writeAtomic(payload)
    return {
      count: books.length,
      bytes: Buffer.byteLength(payload, 'utf8'),
      revision: revisionOf(payload),
    }
  })
  writeChain = task
  return task
}
