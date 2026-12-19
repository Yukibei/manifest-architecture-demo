<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  getAllManifests,
  findManifestsByIntent,
  matchManifestScript,
  getManifestCapabilitySummary
} from './manifest/manifestRegistry.js'
import { getUniversalAdapter } from './adapters/universalAdapter.js'
import { AGENT_ACTION_TYPES } from './adapters/actionTypes.js'

const router = useRouter()
const route = useRoute()

// ── Agent 输入面板 ──
const intentText = ref('')
const selectedAction = ref('triggerButton')
const targetElementKey = ref('submit-btn')
const targetFieldValue = ref('demo value')

// ── 日志 ──
const logs = ref([])

function log(message, level = 'info') {
  const time = new Date().toLocaleTimeString('en-US', { hour12: false })
  logs.value.push({ time, message, level })
  if (logs.value.length > 100) logs.value.shift()
}

// ── 已注册 manifest ──
const allManifests = computed(() => getAllManifests())

// ── 当前页面 manifest ──
const currentManifest = computed(() => {
  return allManifests.value.find(m => m.route === route.path) || null
})

// ── 意图匹配 ──
async function tryMatchIntent() {
  if (!intentText.value.trim()) {
    log('请输入意图文本', 'fail')
    return
  }

  log(`> 解析意图: "${intentText.value}"`, 'info')

  // 1. 找匹配的 manifest 能力
  const matched = findManifestsByIntent(intentText.value)
  if (matched.length > 0) {
    log(`✓ 命中 ${matched.length} 个能力: ${matched.map(m => m.capabilityKey).join(', ')}`, 'ok')
  }

  // 2. 找匹配的剧本
  const script = matchManifestScript(intentText.value)
  if (script) {
    log(`✓ 命中剧本: ${script.scriptKey} (${script.steps.length} 步)`, 'ok')
    // 跳转到对应页面
    const m = allManifests.value.find(x => x.pageKey === script.scriptKey.replace('-auto', ''))
    if (m && m.route !== route.path) {
      router.push(m.route)
      log(`→ 已切换到页面: ${m.route}`, 'info')
    }
    // 自动执行剧本步骤
    await new Promise(r => setTimeout(r, 500))
    for (const step of script.steps) {
      await executeAction({ kind: step.action, payload: step.payload || {} }, m?.pageKey)
      await new Promise(r => setTimeout(r, 400))
    }
  } else if (matched.length === 0) {
    log('✗ 未匹配到任何能力或剧本', 'fail')
  }
}

// ── 直接执行 action ──
async function executeAction(action, pageKey) {
  pageKey = pageKey || currentManifest.value?.pageKey
  if (!pageKey) {
    log('✗ 当前页面无 manifest', 'fail')
    return
  }

  const adapter = getUniversalAdapter(pageKey)
  if (!adapter) {
    log(`✗ 未找到 ${pageKey} 的适配器`, 'fail')
    return
  }

  log(`> ${action.kind} → ${pageKey}`, 'info')
  const result = await adapter.execute(action)
  log(`${result.status === 'ok' ? '✓' : '✗'} ${result.message}`, result.status === 'ok' ? 'ok' : 'fail')
}

function manualExecute() {
  let payload = {}
  if (selectedAction.value === AGENT_ACTION_TYPES.HIGHLIGHT ||
      selectedAction.value === AGENT_ACTION_TYPES.SCROLL_INTO_VIEW) {
    payload.elementKey = targetElementKey.value
  }
  if (selectedAction.value === AGENT_ACTION_TYPES.SET_FORM_VALUE) {
    payload.fieldKey = targetElementKey.value
    payload.value = targetFieldValue.value
  }
  if (selectedAction.value === AGENT_ACTION_TYPES.TRIGGER_BUTTON) {
    payload.buttonKey = targetElementKey.value
  }
  executeAction({ kind: selectedAction.value, payload })
}

onMounted(() => {
  log('Manifest Architecture Demo loaded', 'info')
  log(`Action types: ${Object.values(AGENT_ACTION_TYPES).length}`, 'info')
  log('Try: "搜索这张图片" or "生成一份报告"', 'info')
})
</script>

<template>
  <header class="app-header">
    <h1>🤖 Manifest Architecture Demo</h1>
    <div class="subtitle">
      Self-describing pages × Universal adapter × LLM agent orchestration
      &nbsp;·&nbsp;
      <a href="https://github.com/Yukibei/manifest-architecture-demo" style="color:#fde68a">GitHub</a>
      &nbsp;·&nbsp;
      <a href="https://admin.hooppupil.me" style="color:#fde68a">Production: Hoop Pupil</a>
    </div>
  </header>

  <nav class="app-nav">
    <router-link to="/demo-a">📷 Demo A · Image Search</router-link>
    <router-link to="/demo-b">📝 Demo B · Form Generator</router-link>
  </nav>

  <main class="app-body">
    <!-- 页面区 -->
    <div class="page-container">
      <router-view />
    </div>

    <!-- AI Agent 调度面板 -->
    <aside class="agent-panel">
      <h3>🎯 Agent Console</h3>

      <div style="margin-bottom: 1rem; font-size: 0.75rem; color: #64748b;">
        Registered manifests: <strong>{{ allManifests.length }}</strong><br />
        Current page: <strong>{{ currentManifest?.title || '(no manifest)' }}</strong>
      </div>

      <h3 style="margin-top: 1rem;">🔮 Try Natural Language</h3>
      <input
        v-model="intentText"
        placeholder="e.g. 搜索这张图片 / generate report"
        @keyup.enter="tryMatchIntent"
      />
      <button class="primary" @click="tryMatchIntent">Match Intent →</button>

      <h3 style="margin-top: 1.5rem;">⚙️ Manual Action</h3>
      <select v-model="selectedAction">
        <option v-for="t in Object.values(AGENT_ACTION_TYPES)" :key="t" :value="t">{{ t }}</option>
      </select>
      <input v-model="targetElementKey" placeholder="elementKey / buttonKey / fieldKey" />
      <input
        v-if="selectedAction === 'setFormValue'"
        v-model="targetFieldValue"
        placeholder="value"
      />
      <button class="primary" @click="manualExecute">Execute Action</button>

      <h3 style="margin-top: 1.5rem;">📜 Log</h3>
      <div class="agent-log">
        <div v-for="(l, i) in logs" :key="i" :class="`log-${l.level}`">
          [{{ l.time }}] {{ l.message }}
        </div>
      </div>
      <button class="secondary" @click="logs = []" style="margin-top: 0.5rem;">Clear log</button>
    </aside>
  </main>

  <footer class="app-footer">
    Built with Vue 3 + Manifest Architecture &nbsp;·&nbsp;
    Extracted from <a href="https://admin.hooppupil.me">Hoop Pupil</a>
    (CCF-B paper in progress)
    &nbsp;·&nbsp;
    MIT License &nbsp;·&nbsp;
    © Yiling Li
  </footer>
</template>
