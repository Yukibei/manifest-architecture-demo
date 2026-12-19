/**
 * usePageAgent — 页面级 AI 接入 composable
 *
 * 用法: 在任何页面的 <script setup> 中调用:
 *
 *   const { rootRef } = usePageAgent(manifest, {
 *     getResultSummary: () => ({ ... }),
 *     onUpload: (file) => { ... },
 *     onTriggerButton: (key, opts) => { ... },
 *     onSetField: (key, value) => { ... },
 *     onReset: () => { ... }
 *   })
 *
 * 效果: 页面 mount 时自动注册能力/剧本/解读器/适配器，unmount 时自动注销。
 * 无需修改任何中心配置文件。
 *
 * @author Yiling Li
 * @license MIT
 */

import { onMounted, onUnmounted, ref } from 'vue'
import { registerManifest, unregisterManifest } from './manifestRegistry.js'
import { registerPageContext, unregisterPageContext } from '../core/pageContextRegistry.js'
import { findAgentElement } from '../core/domUtils.js'
import { waitForPageCondition } from '../core/waitForPageCondition.js'

/**
 * @param {Object} manifest - 由 createPageManifest 创建的页面声明
 * @param {Object} handlers - 页面操作回调
 * @param {function} [handlers.getResultSummary] - 返回结果摘要
 * @param {function} [handlers.getResultEvidence] - 返回完整结果证据
 * @param {function} [handlers.onUpload] - 处理用户上传 (file) => Promise
 * @param {function} [handlers.onLoadAsset] - 加载内置素材 (file, assetKey) => Promise
 * @param {function} [handlers.onTriggerButton] - 触发按钮 (buttonKey, options) => Promise
 * @param {function} [handlers.onSetField] - 设置表单字段 (fieldKey, value) => Promise
 * @param {function} [handlers.onReset] - 重置页面状态 () => Promise
 * @param {function} [handlers.isReady] - 判断操作是否完成
 * @param {import('vue').Ref} [handlers.rootRef] - 页面根元素 ref
 */
export function usePageAgent(manifest, handlers = {}) {
  const rootRef = handlers.rootRef || ref(null)

  const pageContext = {
    /** 根据 elementKey 获取 DOM 元素 */
    getElement(elementKey) {
      return findAgentElement(rootRef, elementKey)
    },

    /** 根据 action 解析目标元素 */
    resolveActionElement(action) {
      const targetKey = action?.payload?.elementKey || action?.payload?.fieldKey || action?.payload?.buttonKey
      if (!targetKey) return null
      return findAgentElement(rootRef, targetKey)
    },

    /** 返回当前结果摘要 */
    getResultSummary() {
      return handlers.getResultSummary?.() || null
    },

    /** 返回完整结果证据 */
    getResultEvidence() {
      return handlers.getResultEvidence?.() || null
    },

    /** 上传用户素材 */
    async uploadUserAsset(file, options = {}) {
      if (handlers.onUpload) {
        await handlers.onUpload(file, options)
      }
    },

    /** 加载内置演示素材 */
    async loadBuiltinAsset(file, assetKey) {
      if (handlers.onLoadAsset) {
        await handlers.onLoadAsset(file, assetKey)
      } else if (handlers.onUpload) {
        // 降级: 用 upload 通道处理内置素材
        await handlers.onUpload(file)
      }
    },

    /** 设置表单字段 */
    async setField(fieldKey, value) {
      if (handlers.onSetField) {
        await handlers.onSetField(fieldKey, value)
      }
    },

    /** 触发按钮操作（含 4 层时序鲁棒性策略） */
    async triggerButton(buttonKey, options = {}) {
      if (handlers.onTriggerButton) {
        await handlers.onTriggerButton(buttonKey, options)
      }
      // 如果声明了 isReady，自动等待操作完成
      if (handlers.isReady) {
        await waitForPageCondition({
          isReady: handlers.isReady,
          signal: options.signal,
          abortedMessage: '已停止当前动作',
          timeoutMessage: `${manifest.title}操作等待超时`
        })
      }
    },

    /** 重置 */
    async resetTask() {
      if (handlers.onReset) {
        await handlers.onReset()
      }
    }
  }

  onMounted(() => {
    registerManifest(manifest)
    registerPageContext(manifest.pageKey, pageContext)
  })

  onUnmounted(() => {
    unregisterPageContext(manifest.pageKey)
    unregisterManifest(manifest.pageKey)
  })

  return { rootRef, pageContext }
}
