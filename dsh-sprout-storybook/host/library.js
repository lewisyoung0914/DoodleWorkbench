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

function invalid(message, status) {
  return Object.assign(new Error(message), { status })
}

function validateBooks(books) {
  if (!Array.isArray(books)) throw invalid('作品库数据格式不正确', 400)
  for (const book of books) {
    if (!book || typeof book !== 'object') throw invalid('作品库数据格式不正确', 400)
    if (typeof book.id !== 'string' || !book.id.trim()) throw invalid('作品库数据格式不正确', 400)
    if (!Array.isArray(book.pages)) throw invalid('作品库数据格式不正确', 400)
  }
}

export async function loadLibrary() {
  let raw
  try {
    raw = await readFile(libraryPath(), 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return { exists: false, books: [] }
    throw invalid(`读取作品库失败：${error?.message || error}`, 500)
  }
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    throw invalid('作品库文件已损坏：不是有效的 JSON', 500)
  }
  if (!data || typeof data !== 'object' || !Array.isArray(data.books)) {
    throw invalid('作品库文件已损坏：缺少 books 数组', 500)
  }
  return { exists: true, books: data.books }
}

let writeChain = Promise.resolve()

async function writeAtomic(payload) {
  const target = libraryPath()
  const temp = `${target}.tmp`
  try {
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(temp, payload, 'utf8')
    await rename(temp, target)
  } catch (error) {
    await unlink(temp).catch(() => {})
    throw invalid(`保存作品库失败：${error?.message || error}`, 500)
  }
}

export async function saveLibrary(books) {
  validateBooks(books)
  const payload = JSON.stringify({
    version: LIBRARY_VERSION,
    updatedAt: new Date().toISOString(),
    books,
  })
  const bytes = Buffer.byteLength(payload, 'utf8')
  const task = writeChain.catch(() => {}).then(() => writeAtomic(payload))
  writeChain = task
  await task
  return { count: books.length, bytes }
}
