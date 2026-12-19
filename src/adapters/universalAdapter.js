/**
 * 通用页面适配器
 *
 * 处理所有通过 manifest 注册的页面的 action 分发。
 * 不再需要为每个页面单独编写 adapter（论文核心创新之一）。
 *
 * 工作方式:
 * 1. 接收 action
 * 2. 根据 action.payload.pageKey 查找对应 manifest
 * 3. 通过标准 pageContext 接口执行操作
 *
 * 复杂度对比 (论文 §3.3 表 3-2):
 *   传统方案：每个页面 1 个 adapter → O(N) 适配代码
 *   Manifest + Universal Adapter → O(1) 适配代码
 *
 * @author Yiling Li
 * @license MIT
 */

import { AGENT_ACTION_TYPES } from './actionTypes.js'
import { getManifestByKey } from '../manifest/manifestRegistry.js'
import { getPageContext } from '../core/pageContextRegistry.js'

function ok(action, message) {
  return { actionId: action?.actionId || '', status: 'ok', message }
}

function fail(action, message) {
  return { actionId: action?.actionId || '', status: 'failed', message }
}

/**
 * 带重试的元素查找 — 解决 v-if 渲染时序和数据加载时序问题
 * 最多等 20 轮 (约 2000ms)，覆盖 API 数据加载后 DOM 渲染
 *
 * 论文 §3.4 时序鲁棒性 4 层策略之第 1 层。
 */
async function resolveElementWithRetry(pageContext, action) {
  let el = pageContext.resolveActionElement?.(action)
  if (el) return el

  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 100))
    el = pageContext.resolveActionElement?.(action)
    if (el) return el
  }
  return null
}

/**
 * 为指定 manifest 创建适配器实例
 */
export function createUniversalAdapterForManifest(manifest) {
  return {
    pageKey: manifest.pageKey,
    route: manifest.route,

    async execute(action) {
      const pageContext = getPageContext(manifest.pageKey)
      if (!pageContext) {
        return fail(action, `${manifest.title} 页面尚未就绪`)
      }

      // ── 高亮 ──
      if (action.kind === AGENT_ACTION_TYPES.HIGHLIGHT) {
        const el = await resolveElementWithRetry(pageContext, action)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
          el.style.outline = '3px solid #4f46e5'
          el.style.transition = 'outline 0.3s'
          setTimeout(() => { el.style.outline = '' }, 2000)
          return ok(action, `已高亮 ${manifest.title} 区域`)
        }
        return fail(action, '元素未找到')
      }

      // ── 滚动 ──
      if (action.kind === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
        const el = await resolveElementWithRetry(pageContext, action)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
          return ok(action, `已滚动到 ${manifest.title} 区域`)
        }
        return fail(action, '元素未找到')
      }

      // ── 加载内置素材 ──
      if (action.kind === AGENT_ACTION_TYPES.LOAD_BUILTIN_ASSET) {
        const assetKey = action.payload?.assetKey || `${manifest.pageKey}-demo`
        try {
          // demo 中用模拟 File 对象
          const file = new File(['demo content'], `${assetKey}.txt`, { type: 'text/plain' })
          await pageContext.loadBuiltinAsset?.(file, assetKey)
          return ok(action, `已加载 ${manifest.title} 演示素材`)
        } catch (e) {
          return fail(action, `加载演示素材失败: ${e?.message || '未知错误'}`)
        }
      }

      // ── 上传用户素材 ──
      if (action.kind === AGENT_ACTION_TYPES.UPLOAD_USER_ASSET) {
        const file = action.payload?.file
        const files = action.payload?.files
        if (!file) {
          return ok(action, '跳过上传（无附件）')
        }
        try {
          await pageContext.uploadUserAsset?.(file, { files })
          const count = files?.length || 1
          return ok(action, `已上传${count > 1 ? count + '个' : ''}素材到 ${manifest.title}`)
        } catch (e) {
          return fail(action, `上传失败: ${e?.message || ''}`)
        }
      }

      // ── 设置表单值 ──
      if (action.kind === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
        try {
          await pageContext.setField?.(action.payload?.fieldKey, action.payload?.value)
          return ok(action, `已更新 ${manifest.title} 参数`)
        } catch (e) {
          return fail(action, `设置参数失败: ${e?.message || ''}`)
        }
      }

      // ── 触发按钮 ──
      if (action.kind === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
        try {
          await pageContext.triggerButton?.(action.payload?.buttonKey, {
            signal: action.payload?.signal
          })
          return ok(action, `已触发 ${manifest.title} 操作`)
        } catch (e) {
          return fail(action, `操作失败: ${e?.message || ''}`)
        }
      }

      // ── 读取结果摘要 ──
      if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_SUMMARY) {
        const summary = pageContext.getResultSummary?.()
        if (!summary) {
          return fail(action, `${manifest.title} 暂无结果`)
        }
        return ok(action, JSON.stringify(summary))
      }

      // ── 读取结果证据 ──
      if (action.kind === AGENT_ACTION_TYPES.READ_RESULT_EVIDENCE) {
        const evidence = pageContext.getResultEvidence?.()
        if (!evidence) {
          return fail(action, `${manifest.title} 暂无结果证据`)
        }
        return ok(action, JSON.stringify(evidence))
      }

      // ── 重置 ──
      if (action.kind === AGENT_ACTION_TYPES.RESET) {
        try {
          await pageContext.resetTask?.()
          return ok(action, `已重置 ${manifest.title}`)
        } catch (e) {
          return fail(action, `重置失败: ${e?.message || ''}`)
        }
      }

      return fail(action, `${manifest.title} 暂不支持动作: ${action.kind}`)
    }
  }
}

/**
 * 运行时从 manifest 注册表获取适配器（懒创建 + 缓存）
 */
const adapterCache = new Map()

export function getUniversalAdapter(pageKey) {
  if (adapterCache.has(pageKey)) {
    return adapterCache.get(pageKey)
  }
  const manifest = getManifestByKey(pageKey)
  if (!manifest) return null
  const adapter = createUniversalAdapterForManifest(manifest)
  adapterCache.set(pageKey, adapter)
  return adapter
}

export function clearUniversalAdapterCache() {
  adapterCache.clear()
}
