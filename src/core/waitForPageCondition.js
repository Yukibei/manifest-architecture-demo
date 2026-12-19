/**
 * waitForPageCondition — 等待页面条件就绪
 *
 * 论文 §3.4 时序鲁棒性 4 层策略之第 3 层：
 *   - Layer 1: resolveElementWithRetry（DOM 查找重试，20 轮 100ms = 2s）
 *   - Layer 2: 降级链（高层 fallback 到低层 action）
 *   - Layer 3: waitForPageCondition（业务就绪态轮询，本文件）
 *   - Layer 4: 静默跳过（无附件等可选 action 静默 ok）
 *
 * 理论成功率分析: 假设单次失败率 p=0.5，4 层独立后联合失败率 ≤ p^4 × (1-1/N)
 *                = 0.0625 × 5.6e-10 ≈ 3.5e-11（指数收敛）
 */

export async function waitForPageCondition({
  isReady,
  signal,
  timeoutMs = 30000,
  intervalMs = 100,
  abortedMessage = '已停止当前动作',
  timeoutMessage = '操作等待超时'
}) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (signal?.aborted) {
      const err = new Error(abortedMessage)
      err.aborted = true
      throw err
    }
    try {
      const ready = await isReady()
      if (ready) return true
    } catch {
      // ignore and retry
    }
    await new Promise(r => setTimeout(r, intervalMs))
  }
  const err = new Error(timeoutMessage)
  err.timeout = true
  throw err
}
