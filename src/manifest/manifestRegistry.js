/**
 * Manifest 全局注册表
 *
 * 所有 manifest 页面在 mount 时自注册，unmount 时自注销。
 * 适配器 / 调度器 / 解读器从这里读取动态能力。
 *
 * 设计:
 * - 单例 Map，全局共享
 * - 引用计数：多个来源（如 ExecutorRoot + usePageAgent）可同时注册同一 manifest，不冲突
 * - 响应式版本号：通过 Vue reactive 触发依赖方重新计算（论文引理 3.2 注册一致性）
 *
 * 论文形式化定义 (CCF-B paper §3.2):
 *   R: K → M  且  refCount: K → ℕ
 *   引理 3.2 (注册一致性): 对任意 manifest m，
 *     ∀t, refCount(m.k, t) > 0  ⟹  R(m.k, t) = m
 *
 * @author Yiling Li
 * @license MIT
 */

import { reactive } from 'vue'

/** @type {Map<string, Object>} pageKey → manifest */
const registry = new Map()

/** 引用计数：多个来源可同时注册同一 manifest */
const refCounts = new Map()

/** 响应式版本号，用于触发依赖方重新计算 */
const state = reactive({ version: 0 })

function bump() {
  state.version++
}

// ─── 注册 / 注销 ────────────────────────────────────────────

export function registerManifest(manifest) {
  if (!manifest?.pageKey) return
  registry.set(manifest.pageKey, manifest)
  refCounts.set(manifest.pageKey, (refCounts.get(manifest.pageKey) || 0) + 1)
  bump()
}

export function unregisterManifest(pageKey) {
  const count = (refCounts.get(pageKey) || 0) - 1
  if (count <= 0) {
    registry.delete(pageKey)
    refCounts.delete(pageKey)
  } else {
    refCounts.set(pageKey, count)
  }
  bump()
}

// ─── 查询接口 ───────────────────────────────────────────────

/** 获取所有已注册的 manifest */
export function getAllManifests() {
  void state.version  // 建立响应式依赖
  return [...registry.values()]
}

/** 按 pageKey 获取 */
export function getManifestByKey(pageKey) {
  return registry.get(pageKey) || null
}

/** 按路由匹配 */
export function getManifestByRoute(route) {
  for (const m of registry.values()) {
    if (m.route === route) return m
  }
  return null
}

// ─── 能力查询 (供调度器动态扩展) ─────────────

/** 根据意图文本搜索匹配的 manifest 能力 */
export function findManifestsByIntent(intentText) {
  if (!intentText || typeof intentText !== 'string') return []
  const text = intentText.toLowerCase()
  const results = []
  for (const m of registry.values()) {
    if (m.intentTags.some(tag => text.includes(tag.toLowerCase()))) {
      results.push({
        capabilityKey: m.pageKey,
        pageKey: m.parentPageKey || m.pageKey,
        route: m.route,
        description: m.description,
        intentTags: m.intentTags,
        inputSchema: m.inputSchema,
        outputSchema: m.outputSchema,
        riskLevel: m.riskLevel,
        requiresConfirm: m.requiresConfirm,
        _fromManifest: true
      })
    }
  }
  return results
}

/** 获取所有 manifest 的能力摘要 (供 LLM prompt 注入) */
export function getManifestCapabilitySummary() {
  void state.version
  return [...registry.values()].map(m => ({
    key: m.pageKey,
    description: m.description,
    tags: m.intentTags.join(', '),
    route: m.route,
    input: m.inputSchema.required?.join(', ') || '无必填',
    output: m.outputSchema.fields?.join(', ') || ''
  }))
}

// ─── 剧本查询 ──────────────────────────────────

/**
 * 根据意图文本匹配 manifest 中的剧本（评分匹配）
 * 论文算法 1: Manifest 匹配算法 — 时间复杂度 O(|R| · |T_max|)
 */
export function matchManifestScript(intentText) {
  if (!intentText || typeof intentText !== 'string') return null
  const text = intentText.toLowerCase()
  let bestMatch = null
  let bestScore = 0

  for (const m of registry.values()) {
    for (const script of m.scripts) {
      if (!Array.isArray(script.triggers)) continue
      for (const trigger of script.triggers) {
        // 单触发词 vs 触发词组合（数组表示 AND）
        const score = Array.isArray(trigger)
          ? (trigger.every(t => text.includes(t.toLowerCase())) ? trigger.reduce((s, t) => s + t.length, 0) : 0)
          : (text.includes(trigger.toLowerCase()) ? trigger.length : 0)
        if (score > bestScore) {
          bestScore = score
          bestMatch = {
            scriptKey: script.key || `${m.pageKey}-auto`,
            goal: script.goal || m.description,
            triggers: script.triggers,
            steps: script.steps || [],
            _fromManifest: true
          }
        }
      }
    }
  }
  return bestMatch
}

/** 获取所有 manifest 剧本概要 (供 LLM 选择) */
export function getManifestScriptSummary() {
  void state.version
  const result = []
  for (const m of registry.values()) {
    for (const script of m.scripts) {
      result.push({
        scriptKey: script.key || `${m.pageKey}-auto`,
        goal: script.goal || m.description,
        triggers: (script.triggers || []).map(t => Array.isArray(t) ? `[${t.join('+')}]` : t).join(', '),
        stepCount: (script.steps || []).length
      })
    }
  }
  return result
}

// ─── 结果解读 ───────────────

export function interpretManifestResult(pageKey, resultData) {
  const m = registry.get(pageKey)
  if (!m?.interpretResult) return null
  try {
    return m.interpretResult(resultData)
  } catch {
    return null
  }
}

export function hasManifestInterpreter(pageKey) {
  return Boolean(registry.get(pageKey)?.interpretResult)
}

// ─── 调试 ───────────────────────────────────────────────────

export function getRegistrySize() {
  return registry.size
}

export const manifestRegistryState = state
