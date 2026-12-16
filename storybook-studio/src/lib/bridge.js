export const DSH_API_FALLBACK = 'http://127.0.0.1:47831'

export function dshApiBase() {
  return (typeof window !== 'undefined' && window.__SPROUT_DSH_API__) || DSH_API_FALLBACK
}

/** 只有通过 DSH 插件加载的页面（注入过 __SPROUT_DSH_API__）才把作品库交给 Host。 */
export function hasHostBridge() {
  return typeof window !== 'undefined' && Boolean(window.__SPROUT_DSH_API__)
}
