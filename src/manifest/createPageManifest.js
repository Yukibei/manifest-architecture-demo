/**
 * PageManifest 工厂
 *
 * 页面通过 manifest 自描述其 AI 操作能力，替代硬编码的 adapter + capability + script。
 * 任何项目的页面只要声明 manifest，AI Agent 即可自动发现和操作。
 *
 * 设计原则:
 * - 单文件声明: intent + script + element + interpreter 全在一个 manifest 内
 * - 零中心注册: 页面自注册，不需要修改中心配置文件
 * - 向后兼容: 已有的 adapter 继续工作，manifest 系统是增量扩展
 *
 * 论文形式化定义 (CCF-B paper §3.1):
 *   M = (k, r, t, d, T, p, S_setup, E, C, S_script, I, σ_in, σ_out, ρ, c)
 *   共 15 元组（部分字段在本 demo 中合并展示为 13 顶层字段）
 *
 * @author Yiling Li (https://github.com/Yukibei)
 * @license MIT
 */

const REQUIRED_FIELDS = ['pageKey', 'route', 'title', 'description']

/**
 * 创建并校验页面 manifest
 *
 * @param {Object} raw
 * @param {string} raw.pageKey - 唯一标识 (如 'image-search')
 * @param {string} raw.route - 路由路径 (如 '/image-search')
 * @param {string} raw.title - 页面标题
 * @param {string} raw.description - 功能描述 (供 LLM 理解)
 * @param {string[]} [raw.intentTags] - 意图触发词
 * @param {string} [raw.parentPageKey] - 父页面 (子功能场景)
 * @param {Array} [raw.setupSteps] - 进入页面后的前置操作
 * @param {Object} [raw.elements] - 页面元素声明 { key: { role, label, ... } }
 * @param {Object} [raw.capabilities] - 能力声明 { upload, forms, buttons, results }
 * @param {Array} [raw.scripts] - 预定义工作流
 * @param {function} [raw.interpretResult] - 结果解读函数
 * @param {Object} [raw.inputSchema] - 输入参数说明
 * @param {Object} [raw.outputSchema] - 输出字段说明
 * @param {string} [raw.riskLevel] - 风险等级 'low' | 'medium' | 'high'
 * @param {boolean} [raw.requiresConfirm] - 是否需要用户确认
 * @returns {Object} 标准化后的 manifest
 */
export function createPageManifest(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('[PageManifest] manifest 不能为空')
  }

  for (const field of REQUIRED_FIELDS) {
    if (!raw[field]) {
      throw new Error(`[PageManifest] 缺少必填字段: ${field}`)
    }
  }

  return {
    pageKey: raw.pageKey,
    route: raw.route,
    title: raw.title,
    description: raw.description,
    intentTags: Array.isArray(raw.intentTags) ? raw.intentTags : [],
    parentPageKey: raw.parentPageKey || null,
    setupSteps: Array.isArray(raw.setupSteps) ? raw.setupSteps : [],
    elements: raw.elements || {},
    capabilities: raw.capabilities || {},
    scripts: Array.isArray(raw.scripts) ? raw.scripts : [],
    interpretResult: typeof raw.interpretResult === 'function' ? raw.interpretResult : null,
    inputSchema: raw.inputSchema || { required: [], optional: [] },
    outputSchema: raw.outputSchema || { fields: [] },
    riskLevel: raw.riskLevel || 'low',
    requiresConfirm: Boolean(raw.requiresConfirm),
    _isManifest: true
  }
}
