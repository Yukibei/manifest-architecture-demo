/**
 * 9 种标准 Agent Action 类型
 *
 * 论文 §3.3 定义: 通用适配器抽象出有限动作集 A，
 * 使得 N 个页面的接入成本从 O(N) 降至 O(1)。
 */

export const AGENT_ACTION_TYPES = {
  HIGHLIGHT: 'highlight',                    // 高亮指定元素
  SCROLL_INTO_VIEW: 'scrollIntoView',        // 滚动到视图
  LOAD_BUILTIN_ASSET: 'loadBuiltinAsset',    // 加载内置演示素材
  UPLOAD_USER_ASSET: 'uploadUserAsset',      // 上传用户素材
  SET_FORM_VALUE: 'setFormValue',            // 设置表单字段值
  TRIGGER_BUTTON: 'triggerButton',           // 触发按钮点击
  READ_RESULT_SUMMARY: 'readResultSummary',  // 读取结果摘要
  READ_RESULT_EVIDENCE: 'readResultEvidence', // 读取结果证据
  RESET: 'reset'                             // 重置页面状态
}
