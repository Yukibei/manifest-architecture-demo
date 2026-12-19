/**
 * DOM 工具：根据 elementKey 在页面根元素下查找标记元素
 *
 * 约定：模板中给 AI 可操作的元素加 data-agent-key 属性
 * 例如:  <button data-agent-key="submit">提交</button>
 */

export function findAgentElement(rootRef, elementKey) {
  if (!rootRef?.value || !elementKey) return null
  return rootRef.value.querySelector(`[data-agent-key="${elementKey}"]`)
}
