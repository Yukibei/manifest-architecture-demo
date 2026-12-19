/**
 * 页面上下文注册表
 *
 * 存储每个 manifest 页面的运行时上下文（pageContext），
 * 供 universalAdapter 调用。页面 mount 时由 usePageAgent 自动注册。
 */

const contexts = new Map()

export function registerPageContext(pageKey, context) {
  if (!pageKey || !context) return
  contexts.set(pageKey, context)
}

export function unregisterPageContext(pageKey) {
  contexts.delete(pageKey)
}

export function getPageContext(pageKey) {
  return contexts.get(pageKey) || null
}
