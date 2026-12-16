function sameBook(a, b) {
  if (a === b) return true
  if (!a || !b) return false
  return JSON.stringify(a) === JSON.stringify(b)
}

function timeOf(book) {
  const value = Date.parse(book?.updatedAt || '')
  return Number.isFinite(value) ? value : 0
}

/**
 * 以 base 为共同祖先做书稿级三方合并：本窗口的新增/修改/删除应用到远端最新版本上。
 * 同一本书两边都改时取 updatedAt 较新的一份；远端已删除但本地改过的书保留本地版本。
 */
export function mergeLibraries(baseBooks = [], localBooks = [], remoteBooks = []) {
  const base = new Map(baseBooks.map((book) => [book.id, book]))
  const local = new Map(localBooks.map((book) => [book.id, book]))
  const remote = new Map(remoteBooks.map((book) => [book.id, book]))
  const merged = new Map(remote)

  for (const [id, localBook] of local) {
    if (!base.has(id)) {
      if (!merged.has(id)) merged.set(id, localBook)
      continue
    }
    const baseBook = base.get(id)
    if (sameBook(localBook, baseBook)) continue
    if (!remote.has(id)) {
      merged.set(id, localBook)
      continue
    }
    const remoteBook = remote.get(id)
    if (sameBook(remoteBook, baseBook)) {
      merged.set(id, localBook)
      continue
    }
    merged.set(id, timeOf(localBook) >= timeOf(remoteBook) ? localBook : remoteBook)
  }

  for (const [id, baseBook] of base) {
    if (local.has(id)) continue
    if (!remote.has(id)) continue
    if (sameBook(remote.get(id), baseBook)) merged.delete(id)
  }

  return [...merged.values()]
}
