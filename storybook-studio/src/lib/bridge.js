export const DSH_API_FALLBACK = 'http://127.0.0.1:47831'

export function dshApiBase() {
  return (typeof window !== 'undefined' && window.__SPROUT_DSH_API__) || DSH_API_FALLBACK
}

/**
 * 只有通过 DSH 构建产物加载的页面才把作品库交给 Host。
 * 不能用 __SPROUT_DSH_API__ 判断：index.html 在 `pnpm dev` 下也会注入它。
 * 直接双击打开 app.html（file://）没有同源 Host，退回 localStorage。
 */
export function hasHostBridge() {
  return typeof window !== 'undefined' && window.__SPROUT_HOST_LIBRARY__ === true
}
